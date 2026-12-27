"use client";

import { bookRoute } from "@/lib/learning-routes";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  List,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCcw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ActivityHeader } from "@/components/activity";
import type { Block, BlockType, Page, QuizAttempt } from "@/lib/book-types";
import {
  SCROLL_EDGE_TOLERANCE_PX,
  chapterReadingPercent,
  sequentialReadTarget,
  type ChapterScrollPlacement,
  type SequentialReadDirection,
} from "@/lib/book-reader-navigation";
import { browserStorage } from "@/shared/storage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { SceneHeader, sceneIconClass } from "@/components/study/SceneHeader";
import { notify } from "@/lib/notifications";
import { Dialog } from "@/shared/ui/Dialog";
import { MoreMenu, type MoreMenuItem } from "@/shared/ui/MoreMenu";
import Tooltip from "@/shared/ui/Tooltip";
import BlockRenderer from "./blocks/BlockRenderer";
import type { QuizAttemptArgs } from "./blocks/QuizBlock";
import PageOutlineNav from "./PageOutlineNav";

/**
 * The page itself: one panel on the page's own ground, like a document in the
 * reader, wide enough for text and no wider.
 */
const PAPER_CLASS =
  "relative w-full max-w-[860px] rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-5 py-6 shadow-[var(--shadow-card)] sm:px-7 sm:py-7";

const INSERTABLE_TYPES: BlockType[] = [
  "text",
  "callout",
  "quiz",
  "code",
  "timeline",
  "flash_cards",
  "figure",
  "interactive",
  "animation",
  "deep_dive",
  "user_note",
];
const PENDING_CHAPTER_END_KEY = "deeptutor.book.pendingChapterEnd";
const PENDING_CHAPTER_END_TTL_MS = 30_000;

interface PendingChapterEnd {
  bookId: string;
  pageId: string;
  createdAt: number;
}

function rememberPendingChapterEnd(bookId: string, pageId: string): void {
  browserStorage.writeRaw(
    "session",
    PENDING_CHAPTER_END_KEY,
    JSON.stringify({ bookId, pageId, createdAt: Date.now() }),
  );
}

function hasPendingChapterEnd(bookId: string, pageId: string): boolean {
  const raw = browserStorage.readRaw("session", PENDING_CHAPTER_END_KEY);
  if (!raw) return false;
  try {
    const pending = JSON.parse(raw) as PendingChapterEnd;
    if (
      typeof pending.createdAt !== "number" ||
      Date.now() - pending.createdAt > PENDING_CHAPTER_END_TTL_MS
    ) {
      browserStorage.removeRaw("session", PENDING_CHAPTER_END_KEY);
      return false;
    }
    return pending.bookId === bookId && pending.pageId === pageId;
  } catch {
    browserStorage.removeRaw("session", PENDING_CHAPTER_END_KEY);
    return false;
  }
}

export interface PageReaderProps {
  page: Page | null;
  onRegenerateBlock?: (block: Block) => Promise<void> | void;
  onDeleteBlock?: (block: Block) => void;
  onMoveBlock?: (block: Block, direction: "up" | "down") => void;
  onChangeBlockType?: (block: Block, newType: BlockType) => void;
  onInsertBlock?: (block_type: BlockType) => Promise<void> | void;
  onDeepDive?: (topic: string, blockId: string) => Promise<void> | void;
  onOpenPage?: (pageId: string) => void;
  onQuizAttempt?: (block: Block, args: QuizAttemptArgs) => void;
  /** "Ask the tutor" on a quiz question: hand it to the page chat. */
  onAskTutor?: (question: string) => void;
  /** Reader asked for extra practice on a quiz they got wrong. */
  onRequestSupplement?: (block: Block) => void;
  supplementingBlockId?: string | null;
  regeneratingBlockId?: string | null;
  onUpdateBody?: (block: Block, body: string) => Promise<void> | void;
  /** Previous quiz answers, so they survive leaving and returning. */
  attempts?: QuizAttempt[];
  onRecompile?: () => void;
  pendingDeepDiveTopic?: string | null;
  loading?: boolean;
  bookId?: string;
  bookLanguage?: string;
  // ── Chapter navigation ──
  previousPage?: Page | null;
  nextPage?: Page | null;
  onNavigate?: (pageId: string) => void;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  /** How far down this chapter the reader is, for the chapter progress card. */
  onReadingProgress?: (percent: number) => void;

  /** One line under the title: the book, which chapter of how many. */
  meta?: ReactNode;
  /** The book's chapters, beside the page; behind a button on narrow screens. */
  contents?: ReactNode;
  /** What can be done with the whole book, in the "⋯" menu. */
  bookActions?: readonly (MoreMenuItem | false | null | undefined)[];
  /** Given while the tutor is closed. */
  onOpenTutor?: () => void;

  onCaptureSelection?: (payload: {
    page_id: string;
    block_id: string;
    source_text: string;
    context_before?: string;
    context_after?: string;
    source_locator?: string;
  }) => Promise<void> | void;
}

export default function PageReader({
  page,
  onRegenerateBlock,
  onDeleteBlock,
  onMoveBlock,
  onChangeBlockType,
  onInsertBlock,
  onDeepDive,
  onOpenPage,
  onQuizAttempt,
  onAskTutor,
  onRequestSupplement,
  supplementingBlockId,
  regeneratingBlockId,
  onUpdateBody,
  attempts,
  onRecompile,
  pendingDeepDiveTopic,
  loading = false,
  bookId,
  bookLanguage,
  previousPage,
  nextPage,
  onNavigate,
  bookmarked = false,
  onToggleBookmark,
  onReadingProgress,
  meta,
  contents,
  bookActions = [],
  onOpenTutor,
  onCaptureSelection,
}: PageReaderProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [showInsertMenu, setShowInsertMenu] = useState(false);
  /** The chapter outline starts parked so it never covers the prose unasked. */
  const [outlineCollapsed, setOutlineCollapsed] = useState(true);
  const [inserting, setInserting] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [scrollContainer, setScrollContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const [readingPercent, setReadingPercent] = useState(0);
  const [chapterHasScroll, setChapterHasScroll] = useState(false);
  useEffect(() => {
    onReadingProgress?.(readingPercent);
  }, [onReadingProgress, readingPercent]);
  const pendingScrollPlacementRef = useRef<ChapterScrollPlacement>("start");
  const pendingScrollPlacementPageIdRef = useRef<string | null>(null);
  const lastSeenPageIdRef = useRef<string | null>(null);

  const updateReadingProgress = useCallback(() => {
    if (!scrollContainer) {
      setReadingPercent(0);
      setChapterHasScroll(false);
      return;
    }

    setReadingPercent(
      chapterReadingPercent({
        scrollTop: scrollContainer.scrollTop,
        scrollHeight: scrollContainer.scrollHeight,
        clientHeight: scrollContainer.clientHeight,
      }),
    );
    setChapterHasScroll(
      scrollContainer.scrollHeight - scrollContainer.clientHeight >
        SCROLL_EDGE_TOLERANCE_PX,
    );
  }, [scrollContainer]);

  // Chapter summaries hydrate blocks asynchronously. A requested "end"
  // placement must therefore follow the target page id and wait for its real
  // content instead of using the old or empty content height.
  useEffect(() => {
    if (!scrollContainer || !page) return;

    const isNewPage = lastSeenPageIdRef.current !== page.id;
    lastSeenPageIdRef.current = page.id;
    const requestedPageId = pendingScrollPlacementPageIdRef.current;
    const targetPath = bookRoute(bookId || page.book_id, page.id);
    // State changes before App Router finishes updating the URL. Let the
    // destination route consume this cross-mount intent; the departing page
    // must not clear it during that short transition window.
    const persistedEnd =
      pathname === targetPath && hasPendingChapterEnd(bookId || page.book_id, page.id);
    const pendingMatchesPage = requestedPageId === page.id || persistedEnd;
    const placement = requestedPageId === page.id
      ? pendingScrollPlacementRef.current
      : persistedEnd
        ? "end"
        : "start";
    if (!pendingMatchesPage) {
      pendingScrollPlacementRef.current = "start";
      pendingScrollPlacementPageIdRef.current = null;
    }

    // Content refreshes for the current chapter must never move an active
    // reader. Only a page transition or an explicit pending placement may.
    if (!isNewPage && !pendingMatchesPage) return;

    const waitingForContent =
      page.blocks.length === 0 && (loading || (page.block_count ?? 0) > 0);
    // "Start" is safe on an empty summary and keeps its old scroll position
    // from surviving into the hydrated chapter. "End" must wait for content.
    if (waitingForContent && placement === "end") return;

    const pendingFrames: number[] = [];
    pendingFrames.push(
      window.requestAnimationFrame(() => {
        pendingFrames.push(
          window.requestAnimationFrame(() => {
            scrollContainer.scrollTop =
              placement === "end" ? scrollContainer.scrollHeight : 0;
            updateReadingProgress();
            // Consume the placement only after it has actually reached the
            // DOM. Hydration can rerun this effect between the two frames;
            // clearing earlier loses an owed "land at end" and resets the
            // previous chapter to its first screen.
            pendingScrollPlacementRef.current = "start";
            pendingScrollPlacementPageIdRef.current = null;
            if (persistedEnd) {
              browserStorage.removeRaw("session", PENDING_CHAPTER_END_KEY);
            }
          }),
        );
      }),
    );

    return () => {
      for (const frame of pendingFrames) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [scrollContainer, page, loading, pathname, updateReadingProgress, bookId]);

  useEffect(() => {
    updateReadingProgress();
  }, [updateReadingProgress, page?.id, page?.blocks.length, loading]);

  useEffect(() => {
    if (!scrollContainer) return;
    const handler = () => updateReadingProgress();
    scrollContainer.addEventListener("scroll", handler, { passive: true });
    return () => scrollContainer.removeEventListener("scroll", handler);
  }, [scrollContainer, updateReadingProgress]);

  const normalizeText = useCallback((value: string): string => {
    return (value || "").replace(/\s+/g, " ").trim();
  }, []);

  const captureSelection = useCallback(() => {
    if (!onCaptureSelection || !page) {
      return;
    }
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      notify(t("Please select some text before saving."));
      return;
    }

    const sourceText = normalizeText(selection.toString());
    if (!sourceText) {
      notify(t("Selected text is empty."));
      return;
    }

    const anchor = selection.anchorNode;
    const anchorEl =
      anchor && anchor.nodeType === Node.TEXT_NODE
        ? anchor.parentElement
        : (anchor as HTMLElement | null);
    const blockEl = anchorEl?.closest?.(
      "[data-block-id]",
    ) as HTMLElement | null;
    const blockId = blockEl?.getAttribute("data-block-id") || "";

    const rawContext = blockEl?.textContent || selection.toString();
    const contextText = rawContext || "";
    const normalizedContext = normalizeText(contextText);
    const sourceStart = normalizedContext.indexOf(sourceText);
    const sourceEnd = sourceStart >= 0 ? sourceStart + sourceText.length : -1;
    const beforeStart = sourceStart >= 0 ? Math.max(0, sourceStart - 120) : 0;
    const afterEnd =
      sourceEnd >= 0 ? Math.min(normalizedContext.length, sourceEnd + 120) : 0;
    const contextBefore =
      sourceStart >= 0 ? normalizedContext.slice(beforeStart, sourceStart) : "";
    const contextAfter =
      sourceEnd >= 0 ? normalizedContext.slice(sourceEnd, afterEnd) : "";

    // Persistent content identity consumed by the book API, not a browser URL.
    const sourceLocator = blockId
      ? `/books/${bookId || page.book_id}/pages/${page.id}/blocks/${blockId}`
      : `/books/${bookId || page.book_id}/pages/${page.id}`;

    void onCaptureSelection({
      page_id: page.id,
      block_id: blockId,
      source_text: sourceText,
      context_before: contextBefore,
      context_after: contextAfter,
      source_locator: sourceLocator,
    });
    selection.removeAllRanges();
  }, [onCaptureSelection, normalizeText, page, t, bookId]);

  const navigateSequentially = useCallback(
    (direction: SequentialReadDirection): boolean => {
      // A newly selected chapter may still be compiling. Keep arrows inert in
      // that state so they cannot skip a chapter before its height is known.
      if (loading && page?.blocks.length === 0) return false;

      if (
        !scrollContainer ||
        scrollContainer.clientHeight <= SCROLL_EDGE_TOLERANCE_PX
      ) {
        return false;
      }

      const target = sequentialReadTarget(scrollContainer, direction);
      if (target !== null) {
        scrollContainer?.scrollTo({ top: target });
        return true;
      }

      if (direction === "previous" && previousPage) {
        pendingScrollPlacementRef.current = "end";
        pendingScrollPlacementPageIdRef.current = previousPage.id;
        const currentBookId = bookId || page?.book_id;
        if (currentBookId) rememberPendingChapterEnd(currentBookId, previousPage.id);
        onNavigate?.(previousPage.id);
        return true;
      }
      if (direction === "next" && nextPage) {
        pendingScrollPlacementRef.current = "start";
        pendingScrollPlacementPageIdRef.current = nextPage.id;
        onNavigate?.(nextPage.id);
        return true;
      }
      return false;
    },
    [
      loading,
      bookId,
      nextPage,
      onNavigate,
      page?.book_id,
      page?.blocks.length,
      previousPage,
      scrollContainer,
    ],
  );

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      // Never steal arrow keys from a field the reader is typing in.
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        if (navigateSequentially("previous")) event.preventDefault();
      } else if (event.key === "ArrowRight") {
        if (navigateSequentially("next")) event.preventDefault();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigateSequentially]);

  if (!page) {
    return (
      <div className="flex h-full items-center justify-center text-[var(--muted-foreground)]">
        {t("Select a chapter to start reading.")}
      </div>
    );
  }

  const failedBlocks = page.blocks.filter((block) => block.status === "error");
  /**
   * Is this chapter being written right now?
   *
   * `loading` only covers a compile *this tab* asked for, so every chapter the
   * background worker was writing rendered as a finished, empty page — "This
   * page has no blocks yet" under an "Insert block" button, which reads as a
   * broken chapter the reader is expected to fill in by hand. The chapter's
   * own status is the honest answer and does not care who started the run.
   */
  const writing =
    loading || page.status === "planning" || page.status === "generating";
  /** Owed a run, with nothing working on it — the reader can start one. */
  const queued = !writing && page.status === "pending";
  /**
   * Written, but its blocks have not arrived yet.
   *
   * The book is fetched as summaries — one file per chapter is far too much
   * to pull just to draw a sidebar — so a finished chapter opens with
   * `blocks: []` and `block_count > 0` until `hydratePage` fills it in. That
   * is a load, not an empty chapter, and rendering it as one leaves a blank
   * page under a chapter the sidebar says is ready.
   */
  const hydrating =
    !writing && !queued && page.blocks.length === 0 && (page.block_count ?? 0) > 0;
  const hasFailedBlocks = failedBlocks.length > 0;
  const canCaptureSelection =
    !!onCaptureSelection && !loading && page.blocks.length > 0;

  return (
    // The outer container is `relative` so the floating outline nav can
    // anchor to the viewport-stable column instead of being trapped inside
    // the scrollable inner div.
    <div className="relative flex h-full flex-col">
      <SceneHeader
        title={page.title || t("Untitled chapter")}
        badge={page.status !== "ready" ? <span className="shrink-0 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">{t(page.status)}</span> : null}
        meta={meta}
        actions={
          <>
            {contents ? (
              <button type="button" onClick={() => setContentsOpen(true)} className={`${pageActionClass("secondary")} max-sm:flex-1 rail:hidden`}>
                <List size={15} aria-hidden="true" />
                {t("Contents")}
              </button>
            ) : null}
            {onToggleBookmark && (
              <Tooltip label={bookmarked ? t("Remove bookmark") : t("Bookmark this chapter")}>
                <button type="button" onClick={onToggleBookmark} aria-pressed={bookmarked} aria-label={bookmarked ? t("Remove bookmark") : t("Bookmark this chapter")}
                  className={`${sceneIconClass} aria-pressed:text-[var(--primary)]`}>
                  {bookmarked ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                </button>
              </Tooltip>
            )}
            <MoreMenu
              label={t("More")}
              items={[
                onRecompile && { key: "regenerate", label: loading ? t("Regenerating…") : t("Force regenerate"), icon: <RefreshCcw size={14} aria-hidden="true" />, disabled: loading, onSelect: onRecompile },
                ...bookActions,
              ]}
            />
            {onOpenTutor ? (
              <button type="button" onClick={onOpenTutor} className={`${pageActionClass("secondary")} max-sm:flex-1`}>
                <MessageCircle size={15} aria-hidden="true" />
                {t("Tutor")}
              </button>
            ) : null}
          </>
        }
      />
      {contents && contentsOpen ? (
        <Dialog open placement="right" onClose={() => setContentsOpen(false)} title={t("Contents")} closeLabel={t("Close") as string} bodyClassName="flex min-h-0 flex-1 flex-col px-4 py-3">
          <div className="flex min-h-0 flex-1 flex-col" onClick={(event) => { if ((event.target as Element).closest("button")) setContentsOpen(false); }}>{contents}</div>
        </Dialog>
      ) : null}

      <div className="flex min-h-0 flex-1">
      {contents ? <div className="flex w-[232px] shrink-0 flex-col py-4 pl-4 pr-1 max-rail:hidden [&>nav]:min-h-0 [&>nav]:flex-1">{contents}</div> : null}
      <div
        ref={setScrollContainer}
        data-testid="chapter-scroll-container"
        className="min-w-0 flex-1 overflow-y-auto px-4 py-4 md:px-5"
      >
        {(writing || hydrating) && page.blocks.length === 0 ? (
          <div className={`${PAPER_CLASS} mx-auto`}>
            <ActivityHeader
              orb="composing"
              label={
                hydrating
                  ? t("Loading this chapter…")
                  : page.status === "planning"
                    ? t("Planning the blocks…")
                    : t("Compiling page…")
              }
            />
          </div>
        ) : queued && page.blocks.length === 0 ? (
          // Queued is not empty and not broken. Say which it is, and keep the
          // manual way in: opening a chapter promotes it in the compile queue.
          <div className={`${PAPER_CLASS} mx-auto space-y-3`}>
            <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
              {t(
                "This chapter has not been written yet. It will be generated in turn — or start it now.",
              )}
            </p>
            {onRecompile && (
              <button
                type="button"
                onClick={onRecompile}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--primary)] px-4 py-2 text-[14px] font-medium text-[var(--primary-foreground)] transition hover:opacity-90"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                {t("Generate this chapter")}
              </button>
            )}
          </div>
        ) : (
          <article className={`${PAPER_CLASS} mx-auto flex flex-col gap-6 [&>:first-child]:mt-0`}>
            {page.learning_objectives.length > 0 && (
              <div className="rounded-sm bg-[var(--surface-subtle)] px-4 py-3 text-[14px]">
                <p className="mb-1 text-[13px] font-semibold">{t("In this chapter you will")}</p>
                <ul className="list-disc space-y-0.5 pl-5 leading-relaxed text-[var(--muted-foreground)]">
                  {page.learning_objectives.map((objective, index) => <li key={index}>{objective}</li>)}
                </ul>
              </div>
            )}
            {hasFailedBlocks && (
              <div className="rounded-lg border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[var(--warning-surface)] px-4 py-3 text-[14px] text-[var(--warning-foreground)]">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="font-semibold">
                    {failedBlocks.length === 1
                      ? t("{{count}} block failed", {
                          count: failedBlocks.length,
                        })
                      : t("{{count}} blocks failed", {
                          count: failedBlocks.length,
                        })}
                  </div>
                  {onRecompile && (
                    <button
                      onClick={onRecompile}
                      disabled={loading}
                      className="inline-flex items-center gap-1 rounded-full border border-current px-3 py-1 text-[13px] font-medium hover:bg-[var(--card)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCcw className="h-3.5 w-3.5" />
                      )}
                      {loading ? t("Regenerating…") : t("Regenerate page")}
                    </button>
                  )}
                </div>
                <div className="space-y-1.5 text-[13px]">
                  {failedBlocks.slice(0, 5).map((block) => {
                    const failure = block.metadata?.failure as
                      | { kind?: string; message?: string }
                      | undefined;
                    return (
                      <div
                        key={block.id}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <code className="rounded-xs bg-[var(--card)] px-1.5 py-0.5">
                          {block.type}
                        </code>
                        <span>
                          {failure?.kind || t("error")}:{" "}
                          {block.error ||
                            failure?.message ||
                            t("Unknown error")}
                        </span>
                        {onRegenerateBlock && (
                          <button
                            onClick={() => onRegenerateBlock(block)}
                            disabled={regeneratingBlockId !== null}
                            className="inline-flex items-center gap-1 rounded-full border border-current px-2 py-0.5 text-[12px] font-medium hover:bg-[var(--card)] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {regeneratingBlockId === block.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            {regeneratingBlockId === block.id
                              ? t("Retrying…")
                              : t("Retry block")}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {page.blocks.map((block) => (
              <div
                key={block.id}
                id={`block-${block.id}`}
                className="scroll-mt-6"
              >
                <BlockRenderer
                  block={block}
                  onRegenerate={onRegenerateBlock}
                  regenerating={regeneratingBlockId === block.id}
                  regenerateDisabled={regeneratingBlockId !== null}
                  onDelete={onDeleteBlock}
                  onMove={onMoveBlock}
                  onChangeType={onChangeBlockType}
                  onDeepDive={onDeepDive}
                  onOpenPage={onOpenPage}
                  onQuizAttempt={onQuizAttempt}
                  onAskTutor={onAskTutor}
                  onRequestSupplement={onRequestSupplement}
                  supplementing={supplementingBlockId === block.id}
                  onUpdateBody={onUpdateBody}
                  attempts={attempts}
                  pendingDeepDiveTopic={pendingDeepDiveTopic}
                  bookId={bookId}
                  currentPageId={page.id}
                  bookLanguage={bookLanguage}
                />
              </div>
            ))}
            {page.blocks.length === 0 && !writing && !queued && !hydrating && (
              <p className="text-[14px] text-[var(--muted-foreground)]">
                {t("This chapter is empty.")}
              </p>
            )}

            {onInsertBlock && !writing && !queued && !hydrating && (
              <div className="relative mt-2 flex justify-center">
                <button
                  onClick={() => setShowInsertMenu((v) => !v)}
                  disabled={inserting}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--muted-foreground)] hover:border-[color-mix(in_srgb,var(--foreground)_30%,transparent)] hover:text-[var(--foreground)] disabled:opacity-60"
                >
                  {inserting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {t("Insert block")}
                </button>
                {showInsertMenu && (
                  <div className="absolute top-full mt-1 z-10 grid w-72 grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2 shadow-[0_20px_50px_rgba(0,0,0,.14)]">
                    {INSERTABLE_TYPES.map((blockType) => (
                      <button
                        key={blockType}
                        onClick={async () => {
                          setShowInsertMenu(false);
                          setInserting(true);
                          try {
                            await onInsertBlock(blockType);
                          } finally {
                            setInserting(false);
                          }
                        }}
                        className="rounded-sm px-2.5 py-1.5 text-left text-[13px] text-[var(--foreground)] hover:bg-[var(--muted)]"
                      >
                        {t(blockType)}
                      </button>
                    ))}
                  </div>
                )}
                {canCaptureSelection && (
                  <button
                    type="button"
                    onClick={captureSelection}
                    className="inline-flex items-center justify-center rounded-full border border-dashed border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--muted-foreground)] hover:border-[color-mix(in_srgb,var(--foreground)_30%,transparent)] hover:text-[var(--foreground)]"
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    {t("Save selection")}
                  </button>
                )}
              </div>
            )}
          </article>
        )}
      </div>
      </div>

      {(previousPage || nextPage) && onNavigate && (
        <footer className="border-t border-[var(--border-soft)] bg-[var(--background)] px-3 py-2 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3">
            <NavButton
              page={previousPage}
              direction="previous"
              label={t("Previous chapter")}
              onNavigate={onNavigate}
            />
            <div className="flex min-w-0 shrink-0 flex-col items-center gap-1">
              <span className="hidden text-[12px] text-[var(--muted-foreground)] sm:inline">
                {t("← / → to turn pages")}
              </span>
              {chapterHasScroll && (
                <div className="flex items-center gap-2">
                  {/* On a phone the bar alone says it: the text would squeeze the chapter buttons. */}
                  <span className="hidden text-[12px] tabular-nums text-[var(--muted-foreground)] sm:inline">
                    {t("Chapter progress: {{percent}}%", {
                      percent: readingPercent,
                    })}
                  </span>
                  <progress
                    data-testid="chapter-progress"
                    className="h-1.5 w-12 overflow-hidden rounded-full accent-[var(--success)] sm:w-24 [&::-webkit-progress-bar]:bg-[var(--muted)] [&::-webkit-progress-value]:bg-[var(--success)]"
                    max={100}
                    value={readingPercent}
                    aria-label={t("Chapter progress: {{percent}}%", {
                      percent: readingPercent,
                    })}
                  />
                </div>
              )}
            </div>
            <NavButton
              page={nextPage}
              direction="next"
              label={t("Next chapter")}
              onNavigate={onNavigate}
            />
          </div>
        </footer>
      )}

      {/* Floating outline lives outside the scroll container so it stays
          pinned to the viewport regardless of page scrolling. */}
      {contents ? null : <PageOutlineNav
        key={page.id}
        blocks={page.blocks}
        scrollContainer={scrollContainer}
        language={bookLanguage}
        // Held here, not in the nav: the nav is keyed by page id and so
        // remounts on every chapter, and a preference that resets each
        // chapter is not one.
        collapsed={outlineCollapsed}
        onCollapsedChange={setOutlineCollapsed}
      />}
    </div>
  );
}

function NavButton({
  page,
  direction,
  label,
  onNavigate,
}: {
  page: Page | null | undefined;
  direction: "previous" | "next";
  label: string;
  onNavigate: (pageId: string) => void;
}) {
  if (!page) return <span className="min-w-0 flex-1" />;
  const isNext = direction === "next";
  return (
    <div className="min-w-0 flex-1 [&>span]:w-full">
      <Tooltip label={page.title}>
        <button
          type="button"
          onClick={() => onNavigate(page.id)}
          className={`group inline-flex w-full min-w-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px] text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] ${
            isNext ? "justify-end text-right" : "justify-start text-left"
          }`}
        >
          {!isNext && <ChevronLeft className="h-3.5 w-3.5 shrink-0" />}
          <span className="min-w-0">
            <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
              {label}
            </span>
            <span className="block truncate">{page.title}</span>
          </span>
          {isNext && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
        </button>
      </Tooltip>
    </div>
  );
}
