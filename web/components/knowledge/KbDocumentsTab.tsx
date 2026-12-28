"use client";

import { AlertTriangle, Eye, Folder, FolderInput, FolderPlus, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { inputClass } from "@/components/common/form-styles";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import {
  createKbFolder,
  deleteKbFile,
  KbFileDeleteBlockedError,
  knowledgeBaseFilePath,
  knowledgeBaseFilePreviewTextPath,
  listKnowledgeBaseFiles,
  moveKbFile,
  type KnowledgeBaseFile,
  type KnowledgeUploadPolicy,
} from "@/features/knowledge/api/files";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import type { TaskState } from "@/hooks/useKnowledgeProgress";
import { runBatch } from "@/lib/batch";
import { invalidateClientCache } from "@/lib/client-cache";
import { confirmAction } from "@/lib/confirm";
import { docIconFor, formatBytes } from "@/lib/doc-attachments";
import {
  kbCanUploadDocuments,
  kbHasLiveProgress,
  knowledgeBaseRef,
  resolveKbStatus,
  uploadPolicyForProvider,
  validateFiles,
  type KnowledgeBase,
} from "@/lib/knowledge-helpers";
import { notify } from "@/lib/notifications";
import { formatRelativeTime } from "@/lib/relative-time";
import { errorText } from "@/lib/server-message";
import { apiFetch } from "@/shared/api/client";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { Panel } from "@/shared/ui/Panel";
import FileDropZone from "./FileDropZone";
import KbFilePreview from "./KbFilePreview";
import KbVisualCoverage from "./KbVisualCoverage";

/** A file's index state as the table shows it. */
export type KbDocState =
  | "indexed"
  | "indexing"
  | "queued"
  | "failed"
  | "skipped"
  | "interrupted";

/**
 * Per-document state from the durable indexing run (keyed by the path under
 * ``raw/``, the same as the file list), falling back on the whole KB's state
 * for files the last run did not touch.
 */
export function documentState(
  runStatus: string | undefined,
  kbReady: boolean,
): KbDocState | null {
  switch (runStatus) {
    case "completed":
      return "indexed";
    case "parsing":
    case "parsed":
    case "embedding":
      return "indexing";
    case "pending":
      return "queued";
    case "failed":
    case "invalid_source":
      return "failed";
    case "excluded":
      return "skipped";
    case "unknown":
      return "interrupted";
    default:
      return kbReady ? "indexed" : null;
  }
}

const STATE_CHROME: Record<KbDocState, { label: string; tone: string }> = {
  indexed: { label: "Indexed", tone: "bg-[var(--success-surface)] text-[var(--success-foreground)]" },
  indexing: { label: "Indexing now", tone: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]" },
  queued: { label: "Queued", tone: "bg-[var(--secondary)] text-[var(--muted-foreground)]" },
  failed: { label: "Failed", tone: "bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-[var(--destructive)]" },
  skipped: { label: "Skipped", tone: "bg-[var(--secondary)] text-[var(--muted-foreground)]" },
  interrupted: { label: "Interrupted", tone: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]" },
};

const TAG = "inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-medium";

type RunDoc = { status: string; reason?: string; detail?: string };
interface RunDocs {
  key: string;
  docs: Record<string, RunDoc>;
}

const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf("/")));
const baseOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

interface KbDocumentsTabProps {
  /** The knowledge base's own header: its name, numbers and tabs. */
  header?: ReactNode;
  kb: KnowledgeBase;
  task?: TaskState;
  uploadPolicy: KnowledgeUploadPolicy;
  onUpload: (files: File[], destSubdir?: string) => Promise<void>;
  /** Where uploads are configured in full (folders, history, blocked reasons). */
  onOpenAddDocuments?: () => void;
}

/**
 * What is in a knowledge base (prototype kb.html): its files by folder, with
 * how far each got; the chosen one beside them — read it, move it, take it
 * out — and a drop zone under the table that uploads straight in.
 */
export default function KbDocumentsTab({ header, kb, task, uploadPolicy, onUpload, onOpenAddDocuments }: KbDocumentsTabProps) {
  const { t, i18n } = useTranslation();
  const { isAdmin } = useAuthStatus();
  const kbRef = knowledgeBaseRef(kb);
  const canWrite = !kb.read_only;
  const [entries, setEntries] = useState<KnowledgeBaseFile[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [runDocs, setRunDocs] = useState<RunDocs | null>(null);
  const [picked, setPicked] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [reading, setReading] = useState<KnowledgeBaseFile | null>(null);
  const [moving, setMoving] = useState<{ files: KnowledgeBaseFile[]; clear?: () => void } | null>(null);
  const [addingFolder, setAddingFolder] = useState(false);

  const taskExecuting = task?.executing === true;
  const live = taskExecuting || kbHasLiveProgress(kb);
  const [refreshKey, setRefreshKey] = useState(0);
  // Read again when a running upload or index settles.
  useEffect(() => {
    if (!taskExecuting) setRefreshKey((n) => n + 1);
  }, [taskExecuting]);

  const load = useCallback(async (force: boolean) => {
    try {
      if (force) invalidateClientCache(`knowledge:files:${kbRef}`);
      const files = await listKnowledgeBaseFiles(kbRef, { force });
      setEntries(files);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [kbRef]);
  useEffect(() => {
    void load(refreshKey > 1);
  }, [load, refreshKey]);
  const reload = () => load(true);

  // Per-document state comes from the durable indexing run; poll it while a
  // task is running so the Status column follows along.
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = async () => {
      try {
        const response = await apiFetch(`/api/knowledge-bases/${encodeURIComponent(kbRef)}/indexing-run`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { run: { documents?: RunDocs["docs"] } | null };
        if (!controller.signal.aborted) setRunDocs({ key: kbRef, docs: data.run?.documents ?? {} });
      } catch {
        // The Status column falls back on the KB's own state.
      } finally {
        if (live && !controller.signal.aborted) timer = setTimeout(() => void read(), 5000);
      }
    };
    void read();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [kbRef, live, refreshKey]);

  const kbReady = resolveKbStatus(kb) === "ready";
  const docs = useMemo(() => (runDocs?.key === kbRef ? runDocs.docs : {}), [kbRef, runDocs]);
  const stateOf = useCallback((file: KnowledgeBaseFile) => documentState(docs[file.name]?.status, kbReady), [docs, kbReady]);
  const files = useMemo(
    () => (entries ?? []).filter((entry) => entry.type !== "folder").sort((a, b) => folderOf(a.name).localeCompare(folderOf(b.name)) || baseOf(a.name).localeCompare(baseOf(b.name))),
    [entries],
  );
  const folders = useMemo(
    () => [...new Set([...(entries ?? []).filter((entry) => entry.type === "folder").map((entry) => entry.name), ...files.map((file) => folderOf(file.name))])].filter(Boolean).sort((a, b) => a.localeCompare(b)),
    [entries, files],
  );

  const provider = kb.statistics?.rag_provider || kb.metadata?.rag_provider || "llamaindex";
  const policy = uploadPolicyForProvider(uploadPolicy, provider);
  const indexingHere = (task?.kind === "reindex" || task?.kind === "retry") && task.executing;
  const uploadingHere = (task?.kind === "upload" || task?.kind === "sync") && task.executing;
  const canUpload = canWrite && kbCanUploadDocuments(kb, indexingHere);
  const selection = validateFiles(picked, policy, t);
  const canSubmit = canUpload && selection.validFiles.length > 0 && !submitting && !uploadingHere;
  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onUpload(selection.validFiles);
      setPicked([]);
    } finally {
      setSubmitting(false);
    }
  };

  /** Something cites it: say what, and take it out only when that is accepted (an administrator may insist). */
  const removeOne = async (path: string) => {
    try {
      await deleteKbFile(kbRef, path);
    } catch (reason) {
      if (!(reason instanceof KbFileDeleteBlockedError)) throw reason;
      // Other accounts' referrers arrive as counts only (rule R1).
      const own = reason.references.length ? `\n\n${t("Referenced by: {{items}}", { items: reason.references.map((item) => `${item.referrer_kind}:${item.referrer_id}`).join(", ") })}` : "";
      const others = reason.otherReferences.total > 0 ? `\n\n${t("{{count}} items from other accounts use this material", { count: reason.otherReferences.total })}` : "";
      const details = `${reason.message}${own}${others}`;
      if (reason.code === "requires_confirmation") {
        if (!(await confirmAction({ title: t("Delete this document anyway?"), body: details, confirmLabel: t("Delete") }))) throw new Error(t("Kept"));
        await deleteKbFile(kbRef, path, { confirm: true });
      } else if (isAdmin) {
        if (!(await confirmAction({ title: t("Force delete this document? Items that cite it will lose it."), body: details, confirmLabel: t("Delete") }))) throw new Error(t("Kept"));
        await deleteKbFile(kbRef, path, { force: true });
      } else {
        throw new Error(details);
      }
    }
  };
  const remove = async (chosen: KnowledgeBaseFile[], clear?: () => void) => {
    const one = chosen.length === 1 ? baseOf(chosen[0].name) : "";
    if (!(await confirmAction({
      title: one ? t("Take “{{name}}” out of the knowledge base?", { name: one }) : t("Take {{count}} documents out of the knowledge base?", { count: chosen.length }),
      body: t("The tutor no longer looks things up in it. The stored copy is deleted too."),
      confirmLabel: t("Take out"),
    }))) return;
    try {
      const { complete } = await runBatch({
        title: t("Taking out {{count}} documents", { count: chosen.length }),
        items: chosen.map((file) => ({ key: file.name, label: baseOf(file.name) })),
        work: removeOne,
        said: (count) => (one ? t("Took out “{{name}}”", { name: one }) : t("Took out {{count}} documents", { count })),
      });
      if (complete) clear?.();
    } catch (reason) {
      // Deciding to keep a single document after all is not a failure.
      const said = errorText(reason, t);
      if (said !== t("Kept")) notify(said, { tone: "error" });
    }
    void reload();
  };
  const move = async (chosen: KnowledgeBaseFile[], folder: string, clear?: () => void) => {
    setMoving(null);
    const from = chosen.filter((file) => folderOf(file.name) !== folder);
    if (!from.length) return;
    try {
      const { complete } = await runBatch({
        title: t("Moving {{count}} documents", { count: from.length }),
        items: from.map((file) => ({ key: file.name, label: baseOf(file.name) })),
        work: (path) => moveKbFile(kbRef, path, folder),
        said: (count) => (from.length === 1
          ? folder ? t("Moved to {{name}}", { name: folder }) : t("Moved out of the folder")
          : folder ? t("{{count}} moved to “{{name}}”", { count, name: folder }) : t("{{count}} moved out of the folder", { count })),
        action: () => (from.length === 1 ? { label: t("Undo"), run: () => {
          const name = baseOf(from[0].name);
          void moveKbFile(kbRef, folder ? `${folder}/${name}` : name, folderOf(from[0].name)).then(reload, (reason) => notify(errorText(reason, t), { tone: "error" }));
        } } : undefined),
      });
      if (complete) clear?.();
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    }
    void reload();
  };

  const typeLabel = useCallback((name: string) => {
    const label = docIconFor(name).label;
    return label === "FILE" ? t("File") : label;
  }, [t]);
  const columns = useMemo<Column<KnowledgeBaseFile>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (file) => baseOf(file.name),
      cell: (file) => {
        const { Icon, tint } = docIconFor(file.name);
        return <NameCell icon={<Icon size={16} strokeWidth={1.6} aria-hidden="true" className={`shrink-0 ${tint}`} />} title={baseOf(file.name)} />;
      },
    },
    { key: "type", header: t("Type"), hideBelow: "lg", sort: (file) => typeLabel(file.name), cell: (file) => <span className="text-[13px] text-[var(--muted-foreground)]">{typeLabel(file.name)}</span> },
    { key: "size", header: t("File size"), hideBelow: "lg", className: "whitespace-nowrap", sort: (file) => file.size ?? null, cell: (file) => (typeof file.size === "number" ? formatBytes(file.size) : "—") },
    { key: "state", header: t("Status"), phone: "end", sort: (file) => stateOf(file) ?? "", cell: (file) => <StateTag state={stateOf(file)} /> },
    { key: "updated", header: t("Updated"), align: "right", hideBelow: "xl", phone: "second", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (file) => file.modified ?? null, cell: (file) => (file.modified ? formatRelativeTime(file.modified, i18n?.language) : "—") },
  ], [i18n?.language, stateOf, t, typeLabel]);
  const filters = useMemo<ListFilter<KnowledgeBaseFile>[]>(() => {
    const states = [...new Set(files.map(stateOf))].filter((state): state is KbDocState => state !== null);
    return [
      { key: "state", label: t("Status"), any: t("Any status"), options: states.length > 1 ? states.map((state) => ({ value: state, label: t(STATE_CHROME[state].label) })) : [], test: (file, value) => stateOf(file) === value },
      { key: "folder", label: t("Folder"), any: t("All folders"), options: folders.map((folder) => ({ value: folder, label: folder })), test: (file, value) => folderOf(file.name) === value },
    ];
  }, [files, folders, stateOf, t]);

  return (
    <>
      <ListPage
        header={header}
        label={t("Documents")}
        storageKey="kb-documents"
        rowTestId="kb-document-row"
        loading={entries === null && !loadError}
        error={loadError ? t("Could not load the documents. Refresh to try again.") : null}
        onRetry={() => void reload()}
        rows={files}
        rowKey={(file) => file.name}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search documents"), text: (file) => [file.name] }}
        toolbar={canWrite ? <Button size="sm" variant="secondary" onClick={() => setAddingFolder(true)}><FolderPlus size={14} aria-hidden="true" />{t("New folder")}</Button> : null}
        group={folders.length ? {
          of: (file) => folderOf(file.name),
          header: (folder, rows) => (
            <span className="inline-flex items-center gap-2"><Folder size={14} aria-hidden="true" />{folder || t("In no folder")} · {t("{{count}} documents", { count: rows.length })}</span>
          ),
        } : undefined}
        note={t("While documents are being indexed, the ones that are done can already be looked up.")}
        bulk={canWrite ? {
          actions: (chosen, clear) => (
            <>
              <Button size="sm" variant="secondary" onClick={() => setMoving({ files: chosen, clear })}><FolderInput size={14} aria-hidden="true" />{t("Move to…")}</Button>
              <Button size="sm" variant="danger" onClick={() => void remove(chosen, clear)}><Trash2 size={14} aria-hidden="true" />{t("Take out")}</Button>
            </>
          ),
        } : undefined}
        onOpen={setReading}
        detail={(file) => {
          const run = docs[file.name];
          return (
            <div data-testid="kb-document-detail">
              <DetailHead title={baseOf(file.name)} meta={[typeLabel(file.name), typeof file.size === "number" ? formatBytes(file.size) : "", file.modified ? formatRelativeTime(file.modified, i18n?.language) : ""].filter(Boolean).join(" · ")}>
                <button type="button" className={pageActionClass("primary")} onClick={() => setReading(file)}><Eye size={14} aria-hidden="true" />{t("Read it")}</button>
                {canWrite ? <Button size="sm" variant="secondary" onClick={() => setMoving({ files: [file] })}><FolderInput size={14} aria-hidden="true" />{t("Move to…")}</Button> : null}
                {canWrite ? <Button size="sm" variant="danger" onClick={() => void remove([file])}>{t("Take out")}</Button> : null}
              </DetailHead>
              <DetailSection title={t("How far it got")}>
                <StateTag state={stateOf(file)} />
                {run?.reason || run?.detail ? <p className="mt-2 whitespace-pre-wrap break-words text-[13px] text-[var(--muted-foreground)]">{[run.reason, run.detail].filter(Boolean).join(" · ")}</p> : null}
              </DetailSection>
              <DetailSection title={t("Folder")}><p className="text-[13px]">{folderOf(file.name) || t("In no folder")}</p></DetailSection>
              <KbVisualCoverage key={`${kbRef}/${file.name}`} kbName={kbRef} sourcePath={file.name} revision={refreshKey} />
            </div>
          );
        }}
        below={canWrite ? (
          <Panel title={t("Add documents")} className="mt-4" data-testid="kb-docs-dropzone">
            <FileDropZone files={picked} onChange={setPicked} uploadPolicy={policy} disabled={!canUpload || uploadingHere} compact />
            {!canUpload ? (
              <p className="mt-3 text-[13px] text-[var(--muted-foreground)]">
                {t("Uploads are paused for this knowledge base.")}{" "}
                {onOpenAddDocuments ? <button type="button" onClick={onOpenAddDocuments} className="dt-link">{t("See why in Add documents")}</button> : null}
              </p>
            ) : null}
            {picked.length > 0 ? (
              <div className="mt-3 flex justify-end">
                <Button size="sm" disabled={!canSubmit} onClick={() => void submit()}>
                  {submitting || uploadingHere ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} aria-hidden="true" />}
                  {t("Upload")}
                </Button>
              </div>
            ) : null}
          </Panel>
        ) : (
          <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">{t("This knowledge base is read-only: you can search it but not change its documents.")}</p>
        )}
        empty={{ icon: <FileText size={20} strokeWidth={1.8} aria-hidden="true" />, title: t("No documents yet"), description: canWrite ? t("Drop files below; the tutor can look things up in them once they are indexed.") : undefined }}
      />
      {reading ? (
        <Dialog open onClose={() => setReading(null)} size="xl" title={baseOf(reading.name)} closeLabel={t("Close") as string} className="!h-[90vh] !max-w-[1080px]" bodyClassName="flex min-h-0 flex-1 flex-col">
          <KbFilePreview source={{
            filename: reading.name,
            mimeType: reading.mime_type ?? undefined,
            url: knowledgeBaseFilePath(kbRef, reading.name),
            extractedTextUrl: knowledgeBaseFilePreviewTextPath(kbRef, reading.name),
            size: reading.size,
            id: `${kbRef}/${reading.name}`,
          }} />
        </Dialog>
      ) : null}
      {moving ? <MoveDialog folders={folders} count={moving.files.length} onClose={() => setMoving(null)} onMove={(folder) => void move(moving.files, folder, moving.clear)} /> : null}
      {addingFolder ? <FolderDialog kbRef={kbRef} onClose={() => setAddingFolder(false)} onDone={() => { setAddingFolder(false); void reload(); }} /> : null}
    </>
  );
}

function StateTag({ state }: { state: KbDocState | null }) {
  const { t } = useTranslation();
  if (!state) return <span className="text-[var(--muted-foreground)]">—</span>;
  return (
    <span className={`${TAG} ${STATE_CHROME[state].tone}`}>
      {state === "indexing" ? <Loader2 className="h-3 w-3 animate-spin" /> : state === "failed" ? <AlertTriangle className="h-3 w-3" /> : null}
      {t(STATE_CHROME[state].label)}
    </span>
  );
}

function MoveDialog({ folders, count, onClose, onMove }: { folders: string[]; count: number; onClose: () => void; onMove: (folder: string) => void }) {
  const { t } = useTranslation();
  const [folder, setFolder] = useState("");
  return (
    <Dialog open onClose={onClose} size="sm" title={count > 1 ? t("Move {{count}} documents", { count }) : t("Move this document")} closeLabel={t("Close") as string}
      footer={<><Button variant="secondary" onClick={onClose}>{t("Cancel")}</Button><Button onClick={() => onMove(folder)}>{t("Move it here")}</Button></>}>
      <label className="grid gap-1.5 text-[13px] font-medium">
        {t("Folder")}
        <select data-autofocus value={folder} onChange={(event) => setFolder(event.target.value)} className={inputClass}>
          <option value="">{t("In no folder")}</option>
          {folders.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      {folders.length ? null : <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">{t("There is no folder yet; make one first.")}</p>}
    </Dialog>
  );
}

function FolderDialog({ kbRef, onClose, onDone }: { kbRef: string; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await createKbFolder(kbRef, name.trim());
      onDone();
    } catch (reason) {
      setError(errorText(reason, t));
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} size="sm" busy={busy} title={t("New folder")} closeLabel={t("Close") as string}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button disabled={!name.trim() || busy} onClick={() => void create()}>{t("Make the folder")}</Button></>}>
      <input data-autofocus aria-label={t("Folder name")} placeholder={t("Folder name")} value={name} onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void create(); }} className={inputClass} />
      {error ? <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p> : null}
    </Dialog>
  );
}
