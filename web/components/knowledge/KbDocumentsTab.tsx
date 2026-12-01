"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Folder,
  Loader2,
  Search,
  Upload,
} from "lucide-react";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { apiFetch } from "@/shared/api/client";
import {
  listKnowledgeBaseFiles,
  type KnowledgeBaseFile,
  type KnowledgeUploadPolicy,
} from "@/features/knowledge/api/files";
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
import type { TaskState } from "@/hooks/useKnowledgeProgress";
import FileDropZone from "./FileDropZone";
import KbFilesTab from "./KbFilesTab";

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

interface RunDocs {
  key: string;
  docs: Record<string, { status: string; reason?: string; detail?: string }>;
}

interface KbDocumentsTabProps {
  kb: KnowledgeBase;
  task?: TaskState;
  uploadPolicy: KnowledgeUploadPolicy;
  onUpload: (files: File[], destSubdir?: string) => Promise<void>;
  /** Where uploads are configured in full (folders, history, blocked reasons). */
  onOpenAddDocuments?: () => void;
}

/**
 * The Documents tab (2026-12 layout): a table of the KB's files with type,
 * size, index state and last change, plus a drop zone that uploads straight
 * into the KB. "Browse" switches to the existing file tree with its preview
 * and file actions (rename, move, delete, new folder), which stay there.
 */
export default function KbDocumentsTab({
  kb,
  task,
  uploadPolicy,
  onUpload,
  onOpenAddDocuments,
}: KbDocumentsTabProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"table" | "browse">("table");
  const [opened, setOpened] = useState<KnowledgeBaseFile | null>(null);
  const kbRef = knowledgeBaseRef(kb);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div
        role="tablist"
        aria-label={t("Documents")}
        className={`self-start ${SEGMENT_TRACK_CLASS}`}
      >
        {(["table", "browse"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => setMode(key)}
            className={segmentTabClass(mode === key)}
          >
            <span className="text-[13px] font-medium">
              {key === "table" ? t("Table") : t("Browse and preview")}
            </span>
          </button>
        ))}
      </div>
      {mode === "table" ? (
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">
          <KbDocumentsTable
            key={kbRef}
            kb={kb}
            task={task}
            uploadPolicy={uploadPolicy}
            onUpload={onUpload}
            onOpenAddDocuments={onOpenAddDocuments}
            onOpenFile={(file) => {
              setOpened(file);
              setMode("browse");
            }}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--card)]">
          <KbFilesTab
            key={`${kbRef}/${opened?.name ?? ""}`}
            kb={kb}
            task={task}
            initialSelected={opened}
          />
        </div>
      )}
    </div>
  );
}

function KbDocumentsTable({
  kb,
  task,
  uploadPolicy,
  onUpload,
  onOpenAddDocuments,
  onOpenFile,
}: KbDocumentsTabProps & { onOpenFile: (file: KnowledgeBaseFile) => void }) {
  const { t, i18n } = useTranslation();
  const kbRef = knowledgeBaseRef(kb);
  const [entries, setEntries] = useState<KnowledgeBaseFile[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [runDocs, setRunDocs] = useState<RunDocs | null>(null);
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const taskExecuting = task?.executing === true;
  const live = taskExecuting || kbHasLiveProgress(kb);
  const [refreshKey, setRefreshKey] = useState(0);
  // Re-list when a running upload/index settles, like the file browser does.
  useEffect(() => {
    if (!taskExecuting) {
      setRefreshKey((n) => n + 1);
    }
  }, [taskExecuting]);

  useEffect(() => {
    let cancelled = false;
    listKnowledgeBaseFiles(kbRef, { force: refreshKey > 1 })
      .then((files) => {
        if (cancelled) return;
        setEntries(files);
        setLoadError(false);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [kbRef, refreshKey]);

  // Per-document state comes from the durable indexing run; poll it while a
  // task is running so the Status column follows along.
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const response = await apiFetch(
          `/api/knowledge-bases/${encodeURIComponent(kbRef)}/indexing-run`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          run: { documents?: RunDocs["docs"] } | null;
        };
        if (!controller.signal.aborted) {
          setRunDocs({ key: kbRef, docs: data.run?.documents ?? {} });
        }
      } catch {
        // The Status column falls back on the KB's own state.
      } finally {
        if (live && !controller.signal.aborted) {
          timer = setTimeout(() => void load(), 5000);
        }
      }
    };
    void load();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [kbRef, live, refreshKey]);

  const kbReady = resolveKbStatus(kb) === "ready";
  const docs = runDocs?.key === kbRef ? runDocs.docs : {};

  const files = useMemo(
    () => (entries ?? []).filter((entry) => entry.type !== "folder"),
    [entries],
  );
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, KnowledgeBaseFile[]>();
    for (const entry of entries ?? []) {
      if (entry.type === "folder") {
        if (!q && !map.has(entry.name)) map.set(entry.name, []);
        continue;
      }
      if (q && !entry.name.toLowerCase().includes(q)) continue;
      const slash = entry.name.lastIndexOf("/");
      const folder = slash >= 0 ? entry.name.slice(0, slash) : "";
      map.set(folder, [...(map.get(folder) ?? []), entry]);
    }
    return [...map.entries()]
      .filter(([folder, items]) => folder !== "" || items.length > 0)
      .sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
  }, [entries, query]);

  const provider =
    kb.statistics?.rag_provider || kb.metadata?.rag_provider || "llamaindex";
  const policy = uploadPolicyForProvider(uploadPolicy, provider);
  const indexingHere =
    (task?.kind === "reindex" || task?.kind === "retry") && task.executing;
  const uploadingHere =
    (task?.kind === "upload" || task?.kind === "sync") && task.executing;
  const canUpload = !kb.read_only && kbCanUploadDocuments(kb, indexingHere);
  const selection = validateFiles(picked, policy, t);
  const canSubmit =
    canUpload && selection.validFiles.length > 0 && !submitting && !uploadingHere;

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

  const formatModified = (seconds?: number) =>
    seconds
      ? new Date(seconds * 1000).toLocaleString(i18n.language || undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  const typeLabel = (name: string) => {
    const label = docIconFor(name).label;
    return label === "FILE" ? t("File") : label;
  };

  const toggleFolder = (folder: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(folder)) next.delete(folder);
      else next.add(folder);
      return next;
    });

  const TH = "px-4 py-2.5 text-left text-[12px] font-medium text-[var(--muted-foreground)]";
  const TD = "px-4 py-2.5 align-middle text-[13.5px]";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64 max-w-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Search documents")}
            aria-label={t("Search documents")}
            className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--card)] pl-8 pr-3 text-[14px] text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)]"
          />
        </div>
        <span className="ml-auto text-[13px] text-[var(--muted-foreground)]">
          {entries ? t("{{count}} documents", { count: files.length }) : ""}
        </span>
      </div>

      <div className="overflow-x-auto rounded-[18px] border border-[var(--border)] bg-[var(--card)]">
        <table className="w-full min-w-[620px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th scope="col" className={TH}>{t("Name")}</th>
              <th scope="col" className={TH}>{t("Type")}</th>
              <th scope="col" className={TH}>{t("File size")}</th>
              <th scope="col" className={TH}>{t("Status")}</th>
              <th scope="col" className={TH}>{t("Updated")}</th>
            </tr>
          </thead>
          <tbody>
            {entries === null && !loadError ? (
              <tr>
                <td colSpan={5} className={`${TD} py-8 text-center text-[var(--muted-foreground)]`}>
                  <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-label={t("Loading...")} />
                </td>
              </tr>
            ) : loadError ? (
              <tr>
                <td colSpan={5} role="alert" className={`${TD} py-8 text-center text-[var(--destructive)]`}>
                  {t("Could not load the documents. Refresh to try again.")}
                </td>
              </tr>
            ) : groups.length === 0 ? (
              <tr>
                <td colSpan={5} className={`${TD} py-8 text-center text-[var(--muted-foreground)]`}>
                  {query.trim() ? t("No matching documents") : t("No documents yet")}
                </td>
              </tr>
            ) : (
              groups.map(([folder, items]) => {
                const isCollapsed = collapsed.has(folder);
                return [
                  folder ? (
                    <tr key={`folder:${folder}`} className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_45%,transparent)]">
                      <td colSpan={5} className="px-2 py-1.5">
                        <button
                          type="button"
                          aria-expanded={!isCollapsed}
                          onClick={() => toggleFolder(folder)}
                          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-[13.5px] font-semibold text-[var(--foreground)] hover:bg-[var(--secondary)]"
                        >
                          {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          <Folder className="h-4 w-4 text-[var(--muted-foreground)]" />
                          {folder}
                          <span className="text-[12px] font-normal text-[var(--muted-foreground)]">
                            {t("{{count}} documents", { count: items.length })}
                          </span>
                        </button>
                      </td>
                    </tr>
                  ) : null,
                  ...(isCollapsed ? [] : items).map((file) => {
                    const spec = docIconFor(file.name);
                    const Icon = spec.Icon;
                    const runDoc = docs[file.name];
                    const state = documentState(runDoc?.status, kbReady);
                    const base = folder ? file.name.slice(folder.length + 1) : file.name;
                    return (
                      <tr key={file.name} className="border-b border-[var(--border)] last:border-b-0 hover:bg-[color-mix(in_srgb,var(--secondary)_35%,transparent)]">
                        <td className={TD}>
                          <button
                            type="button"
                            onClick={() => onOpenFile(file)}
                            className={`inline-flex max-w-[420px] items-center gap-2 text-left text-[var(--foreground)] hover:underline ${folder ? "pl-6" : ""}`}
                          >
                            <Icon size={15} strokeWidth={1.6} className={`shrink-0 ${spec.tint}`} />
                            <span className="truncate">{base}</span>
                          </button>
                        </td>
                        <td className={`${TD} text-[var(--muted-foreground)]`}>{typeLabel(file.name)}</td>
                        <td className={`${TD} whitespace-nowrap tabular-nums text-[var(--muted-foreground)]`}>
                          {typeof file.size === "number" ? formatBytes(file.size) : "—"}
                        </td>
                        <td className={TD}>
                          {state ? (
                            <span
                              className={`${TAG} ${STATE_CHROME[state].tone}`}
                              title={[runDoc?.reason, runDoc?.detail].filter(Boolean).join(" · ") || undefined}
                            >
                              {state === "indexing" && <Loader2 className="h-3 w-3 animate-spin" />}
                              {state === "failed" && <AlertTriangle className="h-3 w-3" />}
                              {t(STATE_CHROME[state].label)}
                            </span>
                          ) : (
                            <span className="text-[var(--muted-foreground)]">—</span>
                          )}
                        </td>
                        <td className={`${TD} whitespace-nowrap text-[var(--muted-foreground)]`}>
                          {formatModified(file.modified)}
                        </td>
                      </tr>
                    );
                  }),
                ];
              })
            )}
          </tbody>
        </table>
      </div>

      {kb.read_only ? (
        <p className="text-[13px] text-[var(--muted-foreground)]">
          {t("This knowledge base is read-only: you can search it but not change its documents.")}
        </p>
      ) : (
        <div className="space-y-3" data-testid="kb-docs-dropzone">
          <FileDropZone
            files={picked}
            onChange={setPicked}
            uploadPolicy={policy}
            disabled={!canUpload || uploadingHere}
            compact
          />
          {!canUpload && (
            <p className="text-[13px] text-[var(--muted-foreground)]">
              {t("Uploads are paused for this knowledge base.")}{" "}
              {onOpenAddDocuments && (
                <button
                  type="button"
                  onClick={onOpenAddDocuments}
                  className="font-medium text-[var(--foreground)] underline-offset-2 hover:underline"
                >
                  {t("See why in Add documents")}
                </button>
              )}
            </p>
          )}
          {picked.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 py-2 text-[13.5px] font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting || uploadingHere ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                {t("Upload")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
