"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { DownloadButton } from "@/components/common/DownloadButton";
import { downloadAuthenticated } from "@/lib/authenticated-download";
import { bookApi } from "@/lib/book-api";
import { bookRequestRef } from "@/lib/book-sharing";
import { useTranslation } from "react-i18next";
import type { Book, Page } from "@/lib/book-types";
import Tooltip from "@/shared/ui/Tooltip";

const STATUS_LABEL: Record<string, string> = {
  pending: "Queued",
  planning: "Planning",
  generating: "Compiling",
  ready: "Ready",
  partial: "Partial",
  error: "Failed",
};

/**
 * A chapter's state in words, from the reader's side: the one being read,
 * the ones already read, written but not yet opened, being written, failed,
 * not written yet. A coloured dot said the same in a code the reader had to
 * learn; the words fit in the row and need no legend.
 */
type ChapterState = "reading" | "read" | "ready" | "writing" | "failed" | "queued";

const CHAPTER_STATE_LABEL: Record<ChapterState, string> = {
  reading: "Reading now",
  read: "Read",
  ready: "Generated",
  writing: "Generating",
  failed: "Failed",
  queued: "Not generated",
};

function chapterState(page: Page, active: boolean, visited: boolean): ChapterState {
  if (page.status === "error" || page.status === "partial") return "failed";
  if (page.status === "planning" || page.status === "generating") return "writing";
  if (page.status === "pending") return "queued";
  if (active) return "reading";
  return visited ? "read" : "ready";
}

function ChapterStateLabel({ state }: { state: ChapterState }) {
  const { t } = useTranslation();
  const tone =
    state === "reading"
      ? "font-medium text-[var(--warning-foreground)]"
      : state === "read"
        ? "text-[var(--success-foreground)]"
        : state === "failed"
          ? "text-[var(--destructive)]"
          : "text-[var(--muted-foreground)]";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-[12px] ${tone}`}>
      {state === "read" && <Check className="h-3 w-3" aria-hidden="true" />}
      {state === "failed" && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
      {state === "writing" && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
      {t(CHAPTER_STATE_LABEL[state])}
    </span>
  );
}

/** One titled part of the open chapter, listed under it in the column. */
export interface ChapterSection {
  /** The block id; the reader renders it as `#block-<id>`. */
  id: string;
  label: string;
}

export interface ChapterProgressSummary {
  /** How far down the open chapter the reader has scrolled. */
  percent: number;
  /** Quiz questions in this chapter answered / asked. */
  quizDone: number;
  quizTotal: number;
}

export interface BookSidebarProps {
  book: Book | null;
  requestedRef?: string;
  onBackToLibrary: () => void;
  pages?: Page[];
  selectedPageId?: string | null;
  onSelectPage?: (id: string) => void;
  onRebuild?: () => void;
  /** Opens the reviewed chapter/section structure editor. */
  onEditStructure?: () => void;
  rebuilding?: boolean;
  visitedPageIds?: string[];
  bookmarkedPageIds?: string[];
  /** The open chapter's parts, shown nested under it. */
  sections?: ChapterSection[];
  /** The open chapter's progress card, at the foot of the column. */
  chapterProgress?: ChapterProgressSummary | null;
}

export default function BookSidebar({
  book,
  requestedRef,
  onBackToLibrary,
  pages = [],
  selectedPageId = null,
  onSelectPage,
  onRebuild,
  onEditStructure,
  rebuilding = false,
  visitedPageIds,
  bookmarkedPageIds,
  sections = [],
  chapterProgress = null,
}: BookSidebarProps) {
  const { t } = useTranslation();
  // A phone has no room for a 272px chapter list beside the page: it starts
  // as the icon rail there, and the reader can still expand it. The sidebar
  // only mounts once the book has loaded in the browser, so reading the
  // viewport here cannot disagree with a server render.
  const [collapsed, setCollapsed] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(max-width: 767px)").matches),
  );
  const [confirmRebuild, setConfirmRebuild] = useState(false);

  // Destructive controls forget: an armed state that outlives the interaction
  // turns the next stray click into an unconfirmed rebuild.
  useEffect(() => {
    if (!confirmRebuild) return;
    const timer = setTimeout(() => setConfirmRebuild(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmRebuild]);

  // Which part of the open chapter is on screen, so its row can say so.
  const [activeSection, setActiveSection] = useState<string | null>(null);
  // A clicked row stays the active one while the smooth scroll it started
  // passes the parts above it.
  const pinnedRef = useRef(false);
  const sectionKey = sections.map((section) => section.id).join(",");
  useEffect(() => {
    if (!sectionKey || typeof IntersectionObserver === "undefined") return;
    const root = document.querySelector<HTMLElement>(
      '[data-testid="chapter-scroll-container"]',
    );
    const elements = sectionKey
      .split(",")
      .map((id) => document.getElementById(`block-${id}`))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!root || elements.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        // Of the parts crossing the top band, the one that started last is
        // the one being read (the one above it is only its tail).
        const top = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.boundingClientRect.top - a.boundingClientRect.top)[0];
        if (top && !pinnedRef.current) {
          setActiveSection(top.target.id.replace(/^block-/, ""));
        }
      },
      { root, rootMargin: "0px 0px -70% 0px", threshold: 0 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [sectionKey, selectedPageId]);
  const jumpToSection = (id: string) => {
    pinnedRef.current = true;
    window.setTimeout(() => {
      pinnedRef.current = false;
    }, 1200);
    setActiveSection(id);
    document
      .getElementById(`block-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Chapters are numbered as a book numbers them: the overview and a deep
  // dive's own pages do not take a number.
  const chapterNumbers = new Map<string, number>();
  for (const page of pages) {
    if (page.content_type === "overview" || page.parent_page_id) continue;
    chapterNumbers.set(page.id, chapterNumbers.size + 1);
  }

  if (collapsed) {
    return (
      <aside className="flex h-full w-14 flex-col items-center gap-3 border-r border-[var(--border)] bg-[var(--background)] px-2 py-4">
        <Tooltip label={t("All books")}>
          <button
            onClick={onBackToLibrary}
            aria-label={t("All books")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        </Tooltip>
        <Tooltip label={t("Expand chapters")}>
          <button
            onClick={() => setCollapsed(false)}
            aria-label={t("Expand chapters")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </Tooltip>
        <div className="mt-1 h-px w-8 bg-[var(--border)]" />
        <div className="flex flex-1 flex-col items-center gap-1 overflow-y-auto">
          {pages.map((page, index) => {
            const active = page.id === selectedPageId;
            return (
              <Tooltip key={page.id} label={page.title || t("Untitled")}>
                <button
                  onClick={() => onSelectPage?.(page.id)}
                  aria-label={page.title || t("Untitled")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-semibold ${
                    active
                      ? "border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {page.content_type === "overview" ? (
                    <Compass className="h-3.5 w-3.5" />
                  ) : (
                    index + 1
                  )}
                </button>
              </Tooltip>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-[272px] shrink-0 flex-col gap-3 border-r border-[var(--border)] bg-[var(--background)] px-3 py-4">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={onBackToLibrary}
          className="inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-[13px] font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("All books")}
        </button>
        <Tooltip label={t("Collapse chapters")}>
          <button
            onClick={() => setCollapsed(true)}
            aria-label={t("Collapse chapters")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </Tooltip>
      </div>

      {book && (
        <div className="px-1">
          <div
            className="line-clamp-2 font-serif text-[17px] font-bold leading-snug text-[var(--foreground)]"
            title={book.title || t("Untitled book")}
          >
            {book.title || t("Untitled book")}
          </div>
          <div className="mt-1 text-[12px] text-[var(--muted-foreground)]">
            {t(book.status)} ·{" "}
            {t("{{count}} chapters", { count: book.chapter_count || 0 })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 px-1 empty:hidden">
        {book && (
          <DownloadButton
            download={() => downloadAuthenticated(bookApi.exportUrl(requestedRef || bookRequestRef(book)), "book.md")}
            label={t("Export Markdown")}
            icon
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] disabled:opacity-50"
          />
        )}

        {onEditStructure && (
          <button
            type="button"
            onClick={onEditStructure}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] disabled:opacity-50"
          >
            {t("Edit book structure")}
          </button>
        )}

        {/* Rebuild deletes every page AND resets progress — reading position,
            bookmarks, quiz history, notes and in-place edits all go. It needs the
            same two-step confirmation the library uses for deleting a book. */}
        {onRebuild && (
          <div className="contents">
            <button
              type="button"
              onClick={() => {
                if (confirmRebuild) {
                  setConfirmRebuild(false);
                  onRebuild();
                } else {
                  setConfirmRebuild(true);
                }
              }}
              onBlur={() => setConfirmRebuild(false)}
              disabled={rebuilding}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors disabled:opacity-60 ${
                confirmRebuild
                  ? "border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_8%,transparent)] text-[var(--destructive)]"
                  : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {rebuilding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
              {rebuilding
                ? t("Rebuilding…")
                : confirmRebuild
                  ? t("Click again to rebuild")
                  : t("Rebuild book")}
            </button>
            {confirmRebuild && !rebuilding && (
              <p className="w-full px-1 text-[12px] leading-snug text-[var(--muted-foreground)]">
                {t(
                  "Replaces every generated chapter and clears your reading progress, bookmarks, notes and edits.",
                )}
              </p>
            )}
          </div>
        )}
      </div>

      <section className="flex-1 overflow-y-auto">
        {pages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] px-3 py-3 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {t("Pages will appear here once the spine is confirmed.")}
          </div>
        ) : (
          <>
            <div className="mb-1.5 px-1 text-[12px] text-[var(--muted-foreground)]">
              {t("Chapters")}
            </div>
            <ul className="space-y-0.5">
              {pages.map((page) => {
                const active = page.id === selectedPageId;
                const isOverview = page.content_type === "overview";
                const bookmarked = bookmarkedPageIds?.includes(page.id) ?? false;
                const state = chapterState(
                  page,
                  active,
                  visitedPageIds?.includes(page.id) ?? false,
                );
                const number = chapterNumbers.get(page.id);
                const hint = [
                  page.title || t("Untitled"),
                  t(CHAPTER_STATE_LABEL[state]),
                  bookmarked ? t("Bookmarked") : null,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <li key={page.id} className="[&>span]:w-full">
                    <Tooltip label={hint}>
                      <button
                      onClick={() => onSelectPage?.(page.id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border py-2 pr-2.5 text-left text-[14px] leading-snug ${
                        page.parent_page_id ? "pl-6 text-[13px]" : "pl-2.5"
                      } ${
                        active
                          ? "border-[var(--border)] bg-[var(--card)] font-semibold text-[var(--foreground)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                          : isOverview
                            ? "border-dashed border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                            : "border-transparent text-[var(--foreground)] hover:bg-[var(--muted)]"
                      }`}
                    >
                      <span className="flex min-w-0 items-start gap-2">
                        {isOverview ? (
                          <Compass className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                        ) : number !== undefined ? (
                          <span className="w-4 shrink-0 text-right text-[12px] font-normal tabular-nums text-[var(--muted-foreground)]">
                            {number}
                          </span>
                        ) : null}
                        <span className="line-clamp-2">
                          {page.title || t("Untitled")}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {bookmarked && (
                          <Bookmark
                            className="h-3.5 w-3.5 fill-[var(--foreground)] text-[var(--foreground)]"
                            aria-hidden="true"
                          />
                        )}
                        <ChapterStateLabel state={state} />
                      </span>
                      </button>
                    </Tooltip>
                    {active && sections.length > 0 && (
                      <ol
                        aria-label={t("In this chapter")}
                        className="mb-1 ml-5 mt-1 space-y-0.5 border-l border-[var(--border)] pl-2"
                      >
                        {sections.map((section, index) => {
                          const current = section.id === activeSection;
                          return (
                            <li key={section.id}>
                              <button
                                type="button"
                                onClick={() => jumpToSection(section.id)}
                                aria-current={current ? "location" : undefined}
                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug transition ${
                                  current
                                    ? "bg-[var(--muted)] font-medium text-[var(--foreground)]"
                                    : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    current
                                      ? "bg-[var(--success)]"
                                      : "border border-[var(--muted-foreground)]"
                                  }`}
                                />
                                <span className="min-w-0 truncate">
                                  {number !== undefined ? `${number}.${index + 1} ` : ""}
                                  {section.label}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {chapterProgress && (
        <div className="shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--foreground)]">
              {t("This chapter")}
            </span>
            <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">
              {chapterProgress.quizTotal > 0
                ? t("{{percent}}% read · quiz {{done}} / {{total}}", {
                    percent: chapterProgress.percent,
                    done: chapterProgress.quizDone,
                    total: chapterProgress.quizTotal,
                  })
                : t("{{percent}}% read", { percent: chapterProgress.percent })}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={t("Chapter progress: {{percent}}%", {
              percent: chapterProgress.percent,
            })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={chapterProgress.percent}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]"
          >
            <div
              className="h-full rounded-full bg-[var(--success)] transition-[width] duration-300"
              style={{ width: `${chapterProgress.percent}%` }}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
