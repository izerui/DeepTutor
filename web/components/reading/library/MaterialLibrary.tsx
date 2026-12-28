"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FolderPlus, Loader2, Star, Trash2, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { requestedLearningCreation, useLearningCreation, workspaceName } from "@/components/learning/LibraryWorkspace";
import { apiFetch, apiUrl } from "@/lib/api";
import { runBatch } from "@/lib/batch";
import { confirmAction } from "@/lib/confirm";
import { learningLibrary, libraryItemKey } from "@/lib/learning-library";
import { readingCollectionRoute, readingFolderRoute } from "@/lib/learning-routes";
import { notify } from "@/lib/notifications";
import { readingFailureMessage } from "@/lib/reading-failure";
import {
  activateReadingMaterial,
  addReadingWorkspaceMaterial,
  createReadingWorkspace,
  deleteReadingMaterial,
  retryReadingMaterial,
  type ReadingLibraryMaterial,
  type ReadingWorkspace,
} from "@/lib/reading-workspace-api";
import { activeWorkspaceId, scopedUrl, stripBasePath } from "@/lib/workspace-scope";
import { Button } from "@/shared/ui/Button";
import { NameCell, ProgressCell, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";

import { AddMaterialsDialog } from "./AddMaterialsDialog";
import { LibraryViews } from "./LibraryViews";
import { displayUrl, formatBytes, formatDuration, formatTag, MaterialGlyph, relativeDate, sourceKindKey } from "./shared";

const keyOf = (row: ReadingLibraryMaterial) => libraryItemKey(row, row.material_id);
const isPreparing = (row: ReadingLibraryMaterial) => row.status === "processing" || row.status === "queued";
const lastOpened = (row: ReadingLibraryMaterial) => row.last_read_at || row.last_opened_at || 0;
const WEB = new Set(["web", "youtube", "bilibili"]);

/** What it is, in the learner's terms: format, length, where from. */
function useMaterialFacts() {
  const { t } = useTranslation();
  return useCallback((row: ReadingLibraryMaterial) => ({
    kind: formatTag(row) || (t(sourceKindKey[row.source_kind]) as string),
    // Pages for a paginated document, sections for the rest: the word matches what one scrolls through.
    extent: formatDuration(row.duration_seconds) || (row.unit_count ? (t(row.render_mode === "pdf" ? "{{count}} pages" : "{{count}} sections", { count: row.unit_count }) as string) : ""),
    size: formatBytes(row.size_bytes),
    from: WEB.has(row.source_kind) ? displayUrl(row.source_url) : row.filename,
  }), [t]);
}

/**
 * Everything the learner brought in (docs/design/prototype/library.html):
 * documents, web pages, lectures. How far each was read and how much was
 * marked in it, with a look inside beside the list. Opening one starts reading
 * with the tutor; a material in no collection gets one of its own on the way.
 */
export function MaterialLibraryPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const facts = useMaterialFacts();
  const [materials, setMaterials] = useState<ReadingLibraryMaterial[]>([]);
  const [collections, setCollections] = useState<ReadingWorkspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showUpload, setShowUpload] = useState(requestedLearningCreation);
  const creation = useLearningCreation(() => setShowUpload(true));
  const [assigning, setAssigning] = useState<ReadingLibraryMaterial[] | null>(null);
  const untick = useRef<(() => void) | undefined>(undefined);
  const [opening, setOpening] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [library, collectionRows] = await Promise.all([
        learningLibrary<ReadingLibraryMaterial>("materials"),
        learningLibrary<ReadingWorkspace>("reading"),
      ]);
      setMaterials(library.items);
      setCollections(collectionRows.items);
      if (library.unavailable_workspaces.length || collectionRows.unavailable_workspaces.length) setError(t("Some workspaces could not be loaded. Available content is shown."));
      const requested = new URLSearchParams(window.location.search).get("assign");
      if (requested) {
        const named = library.items.find((row) => row.material_id === requested && row.content_workspace_id === activeWorkspaceId());
        if (named) setAssigning([named]);
        const next = new URLSearchParams(window.location.search);
        next.delete("assign");
        router.replace(`${stripBasePath(window.location.pathname)}${next.size ? `?${next}` : ""}`, { scroll: false });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("Could not load your library."));
    } finally {
      setLoading(false);
    }
  }, [t, router]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const preparing = materials.some(isPreparing);
  useEffect(() => {
    if (!preparing) return;
    const timer = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [preparing, refresh]);

  const failed = useCallback((caught: unknown) => notify(caught instanceof Error ? caught.message : String(caught), { tone: "error" }), []);
  const open = useCallback(async (row: ReadingLibraryMaterial) => {
    if (row.status !== "ready" || opening) return;
    const workspace = row.content_workspace_id ?? "";
    setOpening(row.material_id);
    try {
      const held = row.collections?.[0]?.workspace_id;
      const target = held ?? (await createReadingWorkspace({ title: row.title, material_ids: [row.material_id] }, workspace)).workspace_id;
      if (held && workspace === activeWorkspaceId()) await activateReadingMaterial(held, row.material_id).catch(() => undefined);
      router.push(readingCollectionRoute(target, workspace));
    } catch (caught) {
      failed(caught);
      setOpening("");
    }
  }, [failed, opening, router]);
  const assign = (rows: ReadingLibraryMaterial[], clear?: () => void) => {
    untick.current = clear;
    const workspace = rows[0]?.content_workspace_id ?? "";
    // Collections live in one workspace: a material kept elsewhere is filed from there.
    if (rows.length === 1 && workspace !== activeWorkspaceId()) router.push(scopedUrl(`/learning/reading/materials?assign=${encodeURIComponent(rows[0].material_id)}`, workspace));
    else setAssigning(rows.filter((row) => (row.content_workspace_id ?? "") === activeWorkspaceId()));
  };
  const remove = async (rows: ReadingLibraryMaterial[], after?: () => void) => {
    const used = [...new Set(rows.flatMap((row) => row.collections ?? []).map((row) => row.title))];
    const one = rows.length === 1 ? rows[0] : null;
    const sure = await confirmAction({
      title: (one ? t("Delete “{{title}}”?", { title: one.title }) : t("Delete {{count}} materials?", { count: rows.length })) as string,
      body: [
        t("Its text and your highlights in it are deleted too. This cannot be undone."),
        used.length ? t("It also leaves these collections: {{names}}.", { names: used.join(", ") }) : "",
      ].filter(Boolean).join("\n"),
      confirmLabel: t("Delete") as string,
    });
    if (!sure) return;
    const byKey = new Map(rows.map((row) => [keyOf(row), row]));
    try {
      const { complete } = await runBatch({
        title: t("Deleting {{count}} materials", { count: rows.length }) as string,
        items: rows.map((row) => ({ key: keyOf(row), label: row.title })),
        work: (key) => { const row = byKey.get(key)!; return deleteReadingMaterial(row.material_id, row.content_workspace_id ?? ""); },
        said: (count) => t("{{count}} deleted", { count }),
      });
      if (complete) after?.();
    } catch (caught) {
      failed(caught);
    }
    await refresh();
  };

  const rows = useMemo(() => [...materials].sort((a, b) => (lastOpened(b) || b.created_at) - (lastOpened(a) || a.created_at)), [materials]);
  const many = useMemo(() => new Set(materials.map((row) => row.content_workspace_id ?? "")).size > 1, [materials]);
  const none = <span className="text-[var(--muted-foreground)]">—</span>;
  const columns = useMemo<Column<ReadingLibraryMaterial>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (row) => row.title,
      cell: (row) => {
        const { kind, extent } = facts(row);
        return (
          <NameCell
            icon={<span className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-[var(--muted)] text-[var(--muted-foreground)]">{isPreparing(row) ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <MaterialGlyph material={row} />}</span>}
            title={row.title}
            detail={row.status === "failed"
              ? <span className="text-[var(--destructive)]">{readingFailureMessage(row, t) || t("Could not prepare this file")}</span>
              : isPreparing(row) ? `${t("Preparing")} ${row.progress}%` : [kind, extent, many ? workspaceName(row, t) : ""].filter(Boolean).join(" · ")}
          />
        );
      },
    },
    { key: "collections", header: t("Collections"), hideBelow: "xl", className: "max-w-[180px]", cell: (row) => (row.collections?.length ? <span className="line-clamp-1 text-[13px]">{row.collections.map((held) => held.title).join(", ")}</span> : none) },
    { key: "read", header: t("Read so far"), phone: "second", sort: (row) => row.read_percent ?? null, cell: (row) => (row.status !== "ready" ? none : row.read_percent == null ? <span className="text-[13px] text-[var(--muted-foreground)]">{t("Not opened yet")}</span> : <ProgressCell value={row.read_percent / 100} />) },
    { key: "marks", header: t("Highlights"), align: "right", hideBelow: "lg", sort: (row) => row.highlights ?? 0, cell: (row) => row.highlights || none },
    { key: "last", header: t("Last opened"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (row) => lastOpened(row) || null, cell: (row) => (lastOpened(row) ? relativeDate(lastOpened(row), i18n.language) : "—") },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [facts, i18n.language, many, t]);
  const filters = useMemo<ListFilter<ReadingLibraryMaterial>[]>(() => {
    const kinds = new Map(materials.map((row) => [row.source_kind, t(sourceKindKey[row.source_kind]) as string]));
    const held = new Map(materials.flatMap((row) => row.collections ?? []).map((row) => [row.workspace_id, row.title]));
    const workspaces = many ? [...new Set(materials.map((row) => workspaceName(row, t)))] : [];
    const states = [
      ["unread", "Not opened yet", (row: ReadingLibraryMaterial) => row.status === "ready" && row.read_percent == null],
      ["loose", "Not in a collection", (row: ReadingLibraryMaterial) => !row.collections?.length],
      ["preparing", "Preparing", isPreparing],
      ["failed", "Failed", (row: ReadingLibraryMaterial) => row.status === "failed"],
    ] as const;
    return [
      { key: "kind", label: t("Kind"), any: t("All kinds"), options: kinds.size > 1 ? [...kinds].map(([value, label]) => ({ value, label })) : [], test: (row, value) => row.source_kind === value },
      { key: "collection", label: t("Collection"), any: t("All collections"), options: [...held].map(([value, label]) => ({ value, label })), test: (row, value) => Boolean(row.collections?.some((item) => item.workspace_id === value)) },
      { key: "state", label: t("Status"), any: t("Any status"), options: states.filter(([, , test]) => materials.some(test)).map(([value, label]) => ({ value, label: t(label) as string })), test: (row, value) => states.find(([key]) => key === value)?.[2](row) ?? true },
      { key: "workspace", label: t("Workspace"), any: t("All workspaces"), options: workspaces.map((name) => ({ value: name, label: name })), test: (row, value) => workspaceName(row, t) === value },
    ];
  }, [many, materials, t]);

  return (
    <>
      {creation.dialog}
      <ListPage
        title={t("Reading material")}
        action={<button type="button" onClick={creation.begin} className={pageActionClass("primary")}><Upload size={16} strokeWidth={1.8} aria-hidden="true" />{t("Add material")}</button>}
        top={<LibraryViews view="materials" materials={materials.length} collections={collections.length} />}
        error={error}
        onRetry={() => void refresh()}
        loading={loading}
        label={t("Reading material")}
        storageKey="materials"
        rowTestId="material-row"
        rows={rows}
        rowKey={keyOf}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search by title, file name or link"), text: (row) => [row.title, row.filename, row.source_url, ...(row.collections ?? []).map((held) => held.title)] }}
        onOpen={(row) => void open(row)}
        note={t("The tutor quotes from these when it answers, and says where.")}
        bulk={{
          actions: (picked, clear) => (
            <>
              <Button size="sm" variant="secondary" onClick={() => assign(picked, clear)}><FolderPlus size={14} aria-hidden="true" />{t("Add to a collection")}</Button>
              <Button size="sm" variant="danger" onClick={() => void remove(picked, clear)}><Trash2 size={14} aria-hidden="true" />{t("Delete")}</Button>
            </>
          ),
        }}
        detail={(row) => (
          <MaterialDetail row={row} opening={opening === row.material_id} onOpen={() => void open(row)} onAssign={() => assign([row])} onDelete={() => void remove([row])}
            onRetry={() => void retryReadingMaterial(row.material_id, row.content_workspace_id ?? "").then(refresh).catch(failed)} />
        )}
        empty={{
          icon: <Upload size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("You have not added any material yet"),
          description: t("Bring a PDF, a web page or a lecture, then read it with the tutor beside you."),
          action: <button type="button" onClick={creation.begin} className={pageActionClass("primary")}>{t("Add material")}</button>,
        }}
      />
      {showUpload && <AddMaterialsDialog mode="upload" onClose={() => setShowUpload(false)} onDone={() => { setShowUpload(false); void refresh(); }} />}
      {assigning?.length ? (
        <AssignDialog
          materials={assigning}
          collections={collections.filter((row) => (row.content_workspace_id ?? "") === (assigning[0].content_workspace_id ?? ""))}
          onClose={() => setAssigning(null)}
          onAssigned={async (complete) => { setAssigning(null); if (complete) untick.current?.(); await refresh(); }}
        />
      ) : null}
    </>
  );
}

interface Mark { annotation_id: string; quote: string; note: string; locator: number }

function MaterialDetail({ row, opening, onOpen, onAssign, onDelete, onRetry }: { row: ReadingLibraryMaterial; opening: boolean; onOpen: () => void; onAssign: () => void; onDelete: () => void; onRetry: () => void }) {
  const { t, i18n } = useTranslation();
  const { kind, extent, size, from } = useMaterialFacts()(row);
  const workspace = row.content_workspace_id ?? "";
  const ready = row.status === "ready";
  const [text, setText] = useState("");
  const [marks, setMarks] = useState<Mark[]>([]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const read = async <T,>(path: string): Promise<T | null> => {
      const response = await apiFetch(apiUrl(scopedUrl(`/api/reading/materials/${encodeURIComponent(row.material_id)}${path}`, workspace)));
      return response.ok ? ((await response.json()) as T) : null;
    };
    // A look inside; without it the rest of the detail stands.
    read<{ text?: string }>("/units/1").then((unit) => alive && setText((unit?.text ?? "").replace(/\s+/g, " ").trim().slice(0, 260))).catch(() => undefined);
    if (row.highlights) read<Mark[]>("/annotations").then((list) => alive && setMarks((list ?? []).filter((mark) => mark.quote || mark.note).slice(-3).reverse())).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [ready, row.highlights, row.material_id, workspace]);
  return (
    <div data-testid="material-detail">
      <DetailHead title={row.title} meta={[kind, extent].filter(Boolean).join(" · ")}>
        {ready ? <Button variant="primary" className="flex-1" disabled={opening} onClick={onOpen}>{opening ? t("Opening") : t(row.read_percent ? "Go on reading" : "Open and read with the tutor")}</Button>
          : row.status === "failed" ? <Button variant="primary" onClick={onRetry}>{t("Try again")}</Button> : null}
        <MoreMenu label={t("Material menu")} items={[
          { key: "assign", label: t("Add to a collection"), icon: <FolderPlus size={14} aria-hidden="true" />, onSelect: onAssign },
          { key: "delete", label: t("Delete material"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: onDelete },
        ]} />
      </DetailHead>
      {isPreparing(row) ? (
        <DetailSection title={t("Preparing")} note={`${row.progress}%`}>
          <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-[var(--muted)]"><span className="dt-job-bar block h-full rounded-full bg-[var(--brand)]" style={{ width: `${Math.max(4, row.progress)}%` }} /></span>
        </DetailSection>
      ) : row.status === "failed" ? (
        <p className="border-b border-[var(--border-soft)] px-5 py-3 text-[13px] text-[var(--destructive)]">{readingFailureMessage(row, t) || t("Could not prepare this file")}</p>
      ) : null}
      {text ? (
        <DetailSection title={t("A look inside")}>
          <p className="rounded-md border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--ink-secondary)] [mask-image:linear-gradient(#000_55%,transparent)]">{text}</p>
        </DetailSection>
      ) : null}
      {marks.length ? (
        <DetailSection title={t("Highlights and notes")} note={row.highlights}>
          <ul className="space-y-3">
            {marks.map((mark) => (
              <li key={mark.annotation_id} className="border-l-2 border-[var(--brand)] pl-3 text-[13px]">
                {mark.quote ? <p className="line-clamp-3">{mark.quote}</p> : null}
                {mark.note ? <p className="mt-0.5 line-clamp-3 text-[var(--muted-foreground)]">{mark.note}</p> : null}
              </li>
            ))}
          </ul>
        </DetailSection>
      ) : null}
      <DetailSection title={t("Details")}>
        <dl className="space-y-1.5 text-[13px]">
          {([
            [t("Collections"), row.collections?.length ? (
              <span className="flex flex-col items-start">{row.collections.map((held) => <Link key={held.workspace_id} href={readingFolderRoute(held.workspace_id, workspace)} className="dt-link">{held.title}</Link>)}</span>
            ) : <button type="button" className="dt-link" onClick={onAssign}>{t("Add to a collection")}</button>],
            [WEB.has(row.source_kind) ? t("From") : t("File"), <span key="from" className="[overflow-wrap:anywhere]">{from}</span>],
            [t("Size"), size],
            [t("Added"), relativeDate(row.created_at, i18n.language)],
            ...(row.quiz_stars ? [[t("Quiz stars"), <span key="stars" className="inline-flex items-center gap-1 text-warning-foreground"><Star size={12} fill="currentColor" aria-hidden="true" />{row.quiz_stars}</span>]] : []),
          ] as [string, React.ReactNode][]).filter(([, value]) => value).map(([name, value]) => (
            <div key={name} className="grid grid-cols-[84px_minmax(0,1fr)] gap-3"><dt className="text-[var(--muted-foreground)]">{name}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </DetailSection>
    </div>
  );
}

function AssignDialog({
  materials,
  collections,
  onClose,
  onAssigned,
}: {
  materials: ReadingLibraryMaterial[];
  collections: ReadingWorkspace[];
  onClose: () => void;
  onAssigned: (complete: boolean) => Promise<void>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const material = materials[0];
  // A collection every one of them is already in has nothing to receive.
  const available = collections.filter(
    collection => materials.some(row => !(row.collections ?? []).some(held => held.workspace_id === collection.workspace_id))
  );
  const put = async (collectionId: string) => {
    const missing = materials.filter(row => !(row.collections ?? []).some(held => held.workspace_id === collectionId));
    const outcome = await runBatch({
      title: t("Adding {{count}} materials", { count: missing.length }),
      items: missing.map(row => ({ key: row.material_id, label: row.title })),
      work: id => addReadingWorkspaceMaterial(collectionId, id, false),
      said: count => t("{{count}} added to “{{name}}”", { count, name: collections.find(collection => collection.workspace_id === collectionId)?.title ?? t("New collection") }),
    });
    if (!outcome.done.length) throw new Error(t("Save failed."));
    return outcome.complete;
  };

  if (creating) {
    return (
      <AddMaterialsDialog
        mode="create"
        onClose={() => setCreating(false)}
        onDone={({ workspace }) => {
          if (!workspace) {
            setCreating(false);
            return;
          }
          void put(workspace.workspace_id)
            .then(() => router.push(readingFolderRoute(workspace.workspace_id)))
            .catch(() => setCreating(false));
        }}
      />
    );
  }

  return (
    <Dialog open size="sm" busy={Boolean(working)} onClose={onClose} title={t("Add to a collection") as string} closeLabel={t("Close") as string}
      description={materials.length > 1 ? (t("{{count}} materials", { count: materials.length }) as string) : material.title}
      footer={<><Button variant="ghost" className="mr-auto" onClick={() => setCreating(true)}>{t("New collection…")}</Button><Button variant="secondary" onClick={onClose}>{t("Cancel")}</Button></>}>
        <div className="-mx-2">
          {available.length ? (
            available.map(collection => (
              <button
                key={collection.workspace_id}
                type="button"
                disabled={Boolean(working)}
                onClick={() => {
                  setWorking(collection.workspace_id);
                  setError("");
                  void put(collection.workspace_id)
                    .then(onAssigned)
                    .catch(caught =>
                      setError(
                        caught instanceof Error
                          ? caught.message
                          : t("Save failed.")
                      )
                    )
                    .finally(() => setWorking(""));
                }}
                className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2.5 text-left hover:bg-[var(--muted)] disabled:opacity-60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">
                    {collection.title}
                  </span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                    {t("{{count}} materials", {
                      count: collection.tabs.length,
                    })}
                  </span>
                </span>
                {working === collection.workspace_id && (
                  <Loader2 size={13} className="animate-spin" />
                )}
              </button>
            ))
          ) : (
            <p className="px-3 py-6 text-center text-[12px] text-[var(--muted-foreground)]">
              {collections.length
                ? t("It is already in every collection you have.")
                : t("You have no collections yet.")}
            </p>
          )}
        </div>
      {error && <p role="alert" className="mt-2 text-[12px] text-[var(--destructive)]">{error}</p>}
    </Dialog>
  );
}
