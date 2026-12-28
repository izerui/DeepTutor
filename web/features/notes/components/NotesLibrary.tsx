"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { FileText, Loader2, NotebookPen, Pin, PinOff, Plus, Trash2, Upload } from "lucide-react";

import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { runBatch } from "@/lib/batch";
import { deleteCoWriterDocument, importCoWriterDocx } from "@/lib/co-writer-api";
import { notifyCoWriterChanged } from "@/lib/co-writer-events";
import { confirmAction } from "@/lib/confirm";
import { createNote, listNotes, saveNote, type NoteSummary } from "@/lib/notes-api";
import { notify } from "@/lib/notifications";
import { formatRelativeTime } from "@/lib/relative-time";
import { scopedUrl } from "@/lib/workspace-scope";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";

const NoteReview = dynamic(() => import("@/features/notes/components/NoteReview"), {
  ssr: false,
});

export default function CoWriterHomePage() {
  const auth = useAuthStatus();
  const owner = auth.statusAvailable && !auth.loading ? (auth.enabled ? auth.userId : "local") : null;
  return <NoteLibrary key={owner} ready={Boolean(owner)} />;
}

/**
 * The learner's own pages (docs/design/prototype/library.html, 「写作」): one
 * table, pinned pages first, with the chosen page's opening lines and its
 * subpages beside it.
 */
function NoteLibrary({ ready }: { ready: boolean }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [pages, setPages] = useState<NoteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const importInputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setError("");
    try {
      setPages((await listNotes()).documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void refresh();
  }, [ready, refresh]);

  const handleCreate = useCallback(async () => {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const page = await createNote("");
      notifyCoWriterChanged();
      router.push(scopedUrl(`/co-writer/${page.id}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setCreating(false);
    }
  }, [creating, router]);

  const handleImportDocx = useCallback(
    async (file: File | undefined) => {
      if (!file || creating || importing) return;
      setImporting(true);
      setError("");
      try {
        const document = await importCoWriterDocx(file);
        notifyCoWriterChanged();
        router.push(scopedUrl(`/co-writer/${document.id}`));
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setImporting(false);
      }
    },
    [creating, importing, router],
  );

  const failed = (err: unknown) => notify(err instanceof Error ? err.message : String(err), { tone: "error" });
  const togglePin = async (page: NoteSummary) => {
    try {
      await saveNote(page.id, { pinned: !page.pinned, expected_revision: page.revision });
      notifyCoWriterChanged();
      await refresh();
    } catch (err) {
      failed(err);
    }
  };
  const remove = async (picked: NoteSummary[], after?: () => void) => {
    const parents = picked.some((page) => childCounts.get(page.id));
    const sure = await confirmAction({
      title: picked.length === 1 ? t("Delete “{{title}}”?", { title: picked[0].title || t("Untitled") }) : t("Delete {{count}} pages?", { count: picked.length }),
      body: [t("This cannot be undone."), parents ? t("Subpages move up one level.") : ""].filter(Boolean).join(" "),
      confirmLabel: t("Delete page"),
    });
    if (!sure) return;
    try {
      const { complete } = await runBatch({ title: t("Deleting {{count}} pages", { count: picked.length }), items: picked.map((page) => ({ key: page.id, label: page.title || t("Untitled") })), work: deleteCoWriterDocument, said: (count) => t("{{count}} deleted", { count }) });
      if (complete) after?.();
    } catch (err) {
      failed(err);
    }
    notifyCoWriterChanged();
    await refresh();
  };

  const byId = useMemo(() => new Map(pages.map((page) => [page.id, page])), [pages]);
  const childCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const page of pages) if (page.parent_id) counts.set(page.parent_id, (counts.get(page.parent_id) ?? 0) + 1);
    return counts;
  }, [pages]);
  const rows = useMemo(() => [...pages].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updated_at - a.updated_at), [pages]);
  const parentOf = useCallback((page: NoteSummary) => (page.parent_id ? byId.get(page.parent_id) : undefined), [byId]);
  const open = (page: NoteSummary) => router.push(scopedUrl(`/co-writer/${page.id}`));

  const columns = useMemo<Column<NoteSummary>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (page) => page.title,
      cell: (page) => (
        <NameCell
          icon={<span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-[var(--muted)] text-[15px] text-[var(--muted-foreground)]" style={page.cover ? { background: page.cover } : undefined}>{page.icon || <FileText size={15} strokeWidth={1.7} />}</span>}
          title={<>{page.title || t("Untitled")}{page.pinned ? <Pin size={12} aria-label={t("Pinned page")} className="ml-1.5 inline text-[var(--primary)]" /> : null}</>}
          detail={page.preview || t("Empty page")}
        />
      ),
    },
    { key: "in", header: t("Inside"), hideBelow: "lg", className: "max-w-[180px]", sort: (page) => parentOf(page)?.title, cell: (page) => { const parent = parentOf(page); return parent ? <span className="line-clamp-1 text-[13px]">{parent.title || t("Untitled")}</span> : <span className="text-[var(--muted-foreground)]">—</span>; } },
    { key: "children", header: t("Subpages"), align: "right", hideBelow: "xl", sort: (page) => childCounts.get(page.id) ?? 0, cell: (page) => childCounts.get(page.id) || "—" },
    { key: "when", header: t("Last edited"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (page) => page.updated_at, cell: (page) => formatRelativeTime(page.updated_at, i18n.language) },
  ], [childCounts, i18n.language, parentOf, t]);
  const filters = useMemo<ListFilter<NoteSummary>[]>(() => [{
    key: "level", label: t("Show"), any: t("All pages"),
    options: [
      ...(pages.some((page) => page.pinned) ? [{ value: "pinned", label: t("Pinned pages") }] : []),
      ...(childCounts.size ? [{ value: "top", label: t("Top-level pages") }] : []),
    ],
    test: (page, value) => (value === "pinned" ? Boolean(page.pinned) : !parentOf(page)),
  }], [childCounts, pages, parentOf, t]);

  const actions = (
    <>
      <button type="button" onClick={() => importInputRef.current?.click()} disabled={creating || importing} className={pageActionClass("secondary")}>
        {importing ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Upload size={16} strokeWidth={1.8} aria-hidden="true" />}
        {t("Import Word")}
      </button>
      <button type="button" onClick={() => void handleCreate()} disabled={creating || importing} className={pageActionClass()}>
        {creating ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Plus size={16} strokeWidth={1.8} aria-hidden="true" />}
        {t("New page")}
      </button>
    </>
  );
  return (
    <>
      <input
        ref={importInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void handleImportDocx(file);
        }}
      />
      <ListPage<NoteSummary>
        title={t("Notes area")}
        action={ready ? <><NoteReview />{actions}</> : null}
        error={error}
        onRetry={() => void refresh()}
        loading={loading}
        label={t("Notes area")}
        storageKey="pages"
        rowTestId="page-row"
        rows={rows}
        rowKey={(page) => page.id}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search pages…"), text: (page) => [page.title, page.preview] }}
        onOpen={open}
        bulk={{ actions: (picked, clear) => <Button size="sm" variant="danger" onClick={() => void remove(picked, clear)}><Trash2 size={14} aria-hidden="true" />{t("Delete")}</Button> }}
        detail={(page) => {
          const children = pages.filter((item) => item.parent_id === page.id);
          const parent = parentOf(page);
          return (
            <div data-testid="page-detail">
              {page.cover ? <div aria-hidden="true" className="h-16" style={{ background: page.cover }} /> : null}
              <DetailHead title={page.title || (t("Untitled") as string)} meta={parent ? t("Inside “{{title}}”", { title: parent.title || t("Untitled") }) : formatRelativeTime(page.updated_at, i18n.language)}>
                <Button variant="primary" className="flex-1" onClick={() => open(page)}>{t("Open and write")}</Button>
                <MoreMenu label={t("Page actions for {{page}}", { page: page.title || t("Untitled") })} items={[
                  { key: "pin", label: t(page.pinned ? "Unpin" : "Pin to top"), icon: page.pinned ? <PinOff size={14} aria-hidden="true" /> : <Pin size={14} aria-hidden="true" />, onSelect: () => void togglePin(page) },
                  { key: "delete", label: t("Delete page"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: () => void remove([page]) },
                ]} />
              </DetailHead>
              <DetailSection title={t("How it begins")}>
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-[var(--ink-secondary)]">{page.preview || t("Empty page")}</p>
              </DetailSection>
              {children.length ? (
                <DetailSection title={t("Subpages")} note={children.length}>
                  <ul className="-mx-2">
                    {children.map((child) => (
                      <li key={child.id}><button type="button" onClick={() => open(child)} className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] hover:bg-[var(--surface-hover)]"><FileText size={13} aria-hidden="true" className="shrink-0 text-[var(--muted-foreground)]" /><span className="truncate">{child.title || t("Untitled")}</span></button></li>
                    ))}
                  </ul>
                </DetailSection>
              ) : null}
            </div>
          );
        }}
        empty={{
          icon: <NotebookPen size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("You have not written a page yet"),
          description: t("Start a page for a topic, a lecture or a paper. The tutor can help you write and turn it into practice."),
          action: actions,
        }}
      />
    </>
  );
}
