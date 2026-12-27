"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FolderOpen, Loader2, Palette, Plus, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { CourseScopeChip, useCourseScope } from "@/components/courses/CourseScope";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { useCreateRequest, workspaceName } from "@/components/learning/LibraryWorkspace";
import { confirmAction } from "@/lib/confirm";
import { learningLibrary, libraryItemKey } from "@/lib/learning-library";
import { readingCollectionRoute, readingFolderRoute, readingSessionRoute } from "@/lib/learning-routes";
import { notify } from "@/lib/notifications";
import {
  activateReadingMaterial,
  addReadingWorkspaceMaterial,
  deleteReadingWorkspace,
  getReadingWorkspace,
  removeReadingWorkspaceMaterial,
  type ReadingConversation,
  type ReadingLibraryMaterial,
  type ReadingWorkspace,
} from "@/lib/reading-workspace-api";
import { activeWorkspaceId } from "@/lib/workspace-scope";
import { NameCell, ProgressCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { Button } from "@/shared/ui/Button";
import { MoreMenu } from "@/shared/ui/MoreMenu";
import Tooltip from "@/shared/ui/Tooltip";

import { AddMaterialsDialog } from "./AddMaterialsDialog";
import { FolderDialog } from "./FolderDialog";
import { FolderGlyph } from "./FolderGlyph";
import InvidiousAccountFeedback from "./InvidiousAccountFeedback";
import { LibraryViews } from "./LibraryViews";
import { MaterialGlyph, relativeDate } from "./shared";

type FolderDialogState = { mode: "create"; workspaceId: string } | { mode: "edit"; collection: ReadingWorkspace };

const keyOf = (row: ReadingWorkspace) => libraryItemKey(row, row.workspace_id);

/**
 * The collections one reads in: a paper with its survey, the lectures of a
 * course. Everything in one shares its conversations and marks. `folderId`
 * (``/learning/reading/folders/…``) opens the page on that collection.
 */
export function ReadingLibraryPage({ folderId }: { folderId?: string } = {}) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [collections, setCollections] = useState<ReadingWorkspace[]>([]);
  const [materials, setMaterials] = useState<ReadingLibraryMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<FolderDialogState | null>(null);
  const [adding, setAdding] = useState<ReadingWorkspace | null>(null);
  // Present when opened from a course page or a Course Study hand-off.
  const scope = useCourseScope();
  // A new collection starts where the page is; the dialog can move it to
  // another workspace, except inside a course, whose references must stay in
  // the course's own store.
  const create = useCallback((workspaceId = activeWorkspaceId()) => setDialog({ mode: "create", workspaceId }), []);
  useCreateRequest(create);

  const refresh = useCallback(async () => {
    try {
      const [rows, library] = await Promise.all([
        learningLibrary<ReadingWorkspace>("reading"),
        learningLibrary<ReadingLibraryMaterial>("materials"),
      ]);
      setCollections(rows.items);
      setMaterials(library.items);
      setError(rows.unavailable_workspaces.length || library.unavailable_workspaces.length ? (t("Some workspaces could not be loaded. Available content is shown.") as string) : "");
    } catch (caught) {
      // Keep whatever is on screen: an empty list would claim there are no collections.
      setError(caught instanceof Error ? caught.message : t("Could not load your collections."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const preparing = collections.some((row) => row.tabs.some((tab) => tab.material.status === "processing" || tab.material.status === "queued"));
  useEffect(() => {
    if (!preparing) return;
    const timer = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [preparing, refresh]);

  // Opened inside a course, this is that course's shelf: only the collections it references.
  const rows = useMemo(() => {
    const allowed = scope ? new Set(scope.refIds("reading_workspace")) : null;
    return collections
      .filter((row) => !allowed || (allowed.has(row.workspace_id) && (row.content_workspace_id ?? "") === activeWorkspaceId()))
      .sort((a, b) => b.updated_at - a.updated_at);
  }, [collections, scope]);
  const read = useMemo(() => new Map(materials.map((row) => [libraryItemKey(row, row.material_id), row.read_percent ?? 0])), [materials]);
  const readOf = useCallback((row: ReadingWorkspace) => {
    if (!row.tabs.length) return null;
    return row.tabs.reduce((sum, tab) => sum + (read.get(libraryItemKey(row, tab.material.material_id)) ?? 0), 0) / row.tabs.length / 100;
  }, [read]);
  const many = useMemo(() => new Set(collections.map((row) => row.content_workspace_id ?? "")).size > 1, [collections]);

  const columns = useMemo<Column<ReadingWorkspace>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (row) => row.title,
      cell: (row) => <NameCell icon={<FolderGlyph color={row.color} files={row.tabs.length} size={30} />} title={row.title} detail={[row.tabs.length ? t("{{count}} files", { count: row.tabs.length }) : t("Empty"), row.description, many ? workspaceName(row, t) : ""].filter(Boolean).join(" · ")} />,
    },
    { key: "read", header: t("Read so far"), phone: "second", sort: readOf, cell: (row) => <ProgressCell value={readOf(row)} /> },
    { key: "last", header: t("Last opened"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (row) => row.updated_at, cell: (row) => relativeDate(row.updated_at, i18n.language) },
  ], [i18n.language, many, readOf, t]);
  const filters = useMemo<ListFilter<ReadingWorkspace>[]>(() => [
    { key: "workspace", label: t("Workspace"), any: t("All workspaces"), options: many ? [...new Set(collections.map((row) => workspaceName(row, t)))].map((name) => ({ value: name, label: name })) : [], test: (row, value) => workspaceName(row, t) === value },
  ], [collections, many, t]);
  const newButton = (
    <button type="button" onClick={() => create()} className={pageActionClass("primary")}>
      <Plus size={16} strokeWidth={1.8} aria-hidden="true" />{t("New collection")}
    </button>
  );
  const remove = async (row: ReadingWorkspace) => {
    const sure = await confirmAction({
      title: t("Delete “{{title}}”?", { title: row.title }) as string,
      body: t("Its reading conversations are deleted too. The {{count}} materials in it stay in your library.", { count: row.tabs.length }) as string,
      confirmLabel: t("Delete collection") as string,
    });
    if (!sure) return;
    try {
      await deleteReadingWorkspace(row.workspace_id, row.content_workspace_id ?? "");
      notify(t("“{{name}}” is deleted", { name: row.title }));
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : t("Delete failed"), { tone: "error" });
    }
    await refresh();
  };

  return (
    <>
      <ListPage
        title={t("Reading material")}
        meta={scope ? <CourseScopeChip scope={scope} /> : null}
        action={newButton}
        top={<><InvidiousAccountFeedback /><LibraryViews view="collections" materials={materials.length} collections={collections.length} /></>}
        error={error}
        onRetry={() => void refresh()}
        loading={loading}
        label={t("Collections")}
        storageKey="collections"
        rowTestId="collection-row"
        rows={rows}
        rowKey={keyOf}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search collections and materials"), text: (row) => [row.title, row.description, ...row.tabs.map((tab) => tab.material.title)] }}
        initialKey={folderId ? JSON.stringify([activeWorkspaceId(), folderId]) : null}
        onOpen={(row) => router.push(readingCollectionRoute(row.workspace_id, row.content_workspace_id ?? ""))}
        detail={(row) => (
          <CollectionDetail key={`${keyOf(row)}:${row.tabs.length}`} row={row} read={read}
            onAdd={() => setAdding(row)} onEdit={() => setDialog({ mode: "edit", collection: row })} onDelete={() => void remove(row)} onChanged={refresh} />
        )}
        empty={{
          icon: <FolderOpen size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("No collections yet"),
          description: t("A collection is one reading task: a paper with its survey, every lecture of a course, a few chapters of a book. Everything in it shares the same conversations and annotations."),
          action: newButton,
        }}
      />
      {dialog && (
        <FolderDialog
          collection={dialog.mode === "edit" ? dialog.collection : undefined}
          workspaceId={dialog.mode === "create" ? dialog.workspaceId : ""}
          lockWorkspace={Boolean(scope)}
          onClose={() => setDialog(null)}
          onSaved={async (collection, workspaceId) => {
            const created = dialog.mode === "create";
            setDialog(null);
            if (created) {
              await scope?.attach("reading_workspace", collection.workspace_id, collection.title);
              router.push(readingFolderRoute(collection.workspace_id, workspaceId));
            }
            void refresh();
          }}
        />
      )}
      {adding && <AddMaterialsDialog mode="add" workspaceId={adding.workspace_id} onClose={() => setAdding(null)} onDone={() => { setAdding(null); void refresh(); }} />}
    </>
  );
}

function CollectionDetail({ row, read, onAdd, onEdit, onDelete, onChanged }: { row: ReadingWorkspace; read: Map<string, number>; onAdd: () => void; onEdit: () => void; onDelete: () => void; onChanged: () => Promise<void> }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const workspace = row.content_workspace_id ?? "";
  const here = workspace === activeWorkspaceId();
  const href = readingCollectionRoute(row.workspace_id, workspace);
  const [sessions, setSessions] = useState<ReadingConversation[]>([]);
  useEffect(() => {
    // Conversations are read from the workspace the page is in; elsewhere they wait for the reader.
    if (!here) return;
    let alive = true;
    getReadingWorkspace(row.workspace_id).then((result) => alive && setSessions([...result.sessions].sort((a, b) => b.updated_at - a.updated_at))).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [here, row.workspace_id]);
  const openFile = async (materialId: string) => {
    // The reader still opens when this fails; it just starts on the last file read.
    if (here) await activateReadingMaterial(row.workspace_id, materialId).catch(() => undefined);
    router.push(href);
  };
  const takeOut = async (materialId: string, title: string) => {
    try {
      await removeReadingWorkspaceMaterial(row.workspace_id, materialId);
      await onChanged();
      notify(t("“{{title}}” is out of the collection", { title }), {
        action: { label: t("Undo"), run: () => void addReadingWorkspaceMaterial(row.workspace_id, materialId, false).then(onChanged) },
      });
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : t("Could not save."), { tone: "error" });
    }
  };
  return (
    <div data-testid="collection-detail">
      <DetailHead title={row.title} meta={row.description || t("{{count}} files", { count: row.tabs.length })}>
        {row.tabs.length ? <Link href={href} className={`${pageActionClass("primary")} flex-1`}>{t("Start reading")}</Link> : null}
        {here ? <Button variant={row.tabs.length ? "secondary" : "primary"} onClick={onAdd}><Plus size={14} aria-hidden="true" />{t("Add material")}</Button> : <Link href={readingFolderRoute(row.workspace_id, workspace)} className={pageActionClass("secondary")}>{t("Open it there")}</Link>}
        <MoreMenu label={t("Collection menu")} items={[
          { key: "edit", label: t("Rename or recolor"), icon: <Palette size={14} aria-hidden="true" />, onSelect: onEdit },
          { key: "delete", label: t("Delete collection"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: onDelete },
        ]} />
      </DetailHead>
      <DetailSection title={t("Files")} note={row.tabs.length}>
        {row.tabs.length ? (
          <ul className="-mx-2">
            {row.tabs.map(({ material }) => {
              const pending = material.status === "processing" || material.status === "queued";
              const percent = read.get(libraryItemKey(row, material.material_id)) ?? 0;
              return (
                <li key={material.material_id} className="group flex items-center rounded-sm hover:bg-[var(--surface-hover)]">
                  <button type="button" onClick={() => void openFile(material.material_id)} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-left text-[13px]">
                    <span className="shrink-0 text-[var(--muted-foreground)]">{pending ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <MaterialGlyph material={material} />}</span>
                    <span className="min-w-0 flex-1 truncate">{material.title || material.filename}</span>
                    <span className={`shrink-0 text-[12px] ${material.status === "failed" ? "text-[var(--destructive)]" : "text-[var(--muted-foreground)]"}`}>
                      {pending ? t("Preparing") : material.status === "failed" ? t("Failed") : percent ? `${percent}%` : ""}
                    </span>
                  </button>
                  {here ? (
                    <Tooltip label={t("Remove from collection")}>
                      <button type="button" onClick={() => void takeOut(material.material_id, material.title)} aria-label={`${t("Remove from collection")}: ${material.title}`}
                        className="mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-xs text-[var(--muted-foreground)] opacity-0 hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                        <X size={13} aria-hidden="true" />
                      </button>
                    </Tooltip>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">{t("Add papers, chapters, web pages or videos to read them together.")}</p>}
      </DetailSection>
      {here ? (
        <DetailSection title={t("Conversations")} note={sessions.length || undefined}>
          {sessions.length ? (
            <ul className="-mx-2">
              {sessions.slice(0, 6).map((session) => (
                <li key={session.session_id}>
                  <Link href={readingSessionRoute(row.workspace_id, session.session_id, workspace)} className="flex items-baseline gap-2 rounded-sm px-2 py-1.5 text-[13px] hover:bg-[var(--surface-hover)]">
                    <span className="min-w-0 flex-1 truncate">{session.title || t("New reading conversation")}</span>
                    <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">{relativeDate(session.updated_at, i18n.language)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-[13px] text-[var(--muted-foreground)]">{t("Conversations you have while reading this folder appear here.")}</p>}
        </DetailSection>
      ) : null}
    </div>
  );
}
