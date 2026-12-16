"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlignLeft,
  BookOpen,
  ChevronRight,
  Clapperboard,
  Code2,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Loader2,
  type LucideIcon,
  MessageCircle,
  MousePointerClick,
  Sparkles,
  Sticker,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Block, BlockType, BlockStatus } from "@/lib/book-types";
import Tooltip from "@/shared/ui/Tooltip";

const TYPE_ICON: Record<BlockType, LucideIcon> = {
  text: AlignLeft,
  section: BookOpen,
  callout: Sparkles,
  quiz: ListChecks,
  user_note: FileText,
  figure: ImageIcon,
  interactive: MousePointerClick,
  animation: Film,
  video_lesson: Clapperboard,
  code: Code2,
  timeline: Layers,
  flash_cards: Sticker,
  deep_dive: MessageCircle,
  concept_graph: Layers,
};

export const TYPE_LABEL_EN: Record<BlockType, string> = {
  text: "Text",
  section: "Section",
  callout: "Callout",
  quiz: "Quiz",
  user_note: "Note",
  figure: "Figure",
  interactive: "Interactive",
  animation: "Animation",
  video_lesson: "Video Lesson",
  code: "Code",
  timeline: "Timeline",
  flash_cards: "Flash cards",
  deep_dive: "Deep dive",
  concept_graph: "Concept graph",
};

export function shortLabel(block: Block, fallback: string): string {
  const title = (block.title || "").trim();
  if (title) return title;
  const params = (block.params || {}) as Record<string, unknown>;
  const focus = typeof params.focus === "string" ? params.focus.trim() : "";
  if (focus) return focus;
  // A generated section names itself by its first heading (prototype
  // book-read.html: "3.1 什么是线性变换"). The planner's role and variant are
  // internal ids ("deep_dive", "mindmap") and never shown to the reader.
  const payload = (block.payload || {}) as Record<string, unknown>;
  const subsections = Array.isArray(payload.subsections) ? payload.subsections : [];
  for (const sub of subsections) {
    const heading = sub && typeof sub === "object" ? String((sub as { heading?: unknown }).heading ?? "").trim() : "";
    if (heading) return heading;
  }
  // A figure or an interactive part is named by what it shows: the first
  // clause of its description (prototype: "3.2 拖一拖：矩阵的四个数"). An
  // animation's description is its learning goal, so it is named by its
  // summary instead (prototype: "动画 3-1　剪切变换…").
  const summary = block.type === "animation" && typeof payload.summary === "string" ? payload.summary.trim() : "";
  const description = summary || (typeof payload.description === "string" ? payload.description.trim() : "");
  const clause = description.split(/[，。,.;；(（\n]/)[0].trim();
  if (clause) return clause.length > 24 ? `${clause.slice(0, 23)}…` : clause;
  return fallback;
}

function statusDotClass(status: BlockStatus): string {
  switch (status) {
    case "ready":
      return "bg-success";
    case "generating":
      return "bg-warning animate-pulse";
    case "pending":
      return "bg-[color-mix(in_srgb,var(--muted-foreground)_40%,transparent)]";
    case "error":
      return "bg-destructive";
    case "hidden":
      return "bg-[color-mix(in_srgb,var(--muted-foreground)_20%,transparent)]";
    default:
      return "bg-[color-mix(in_srgb,var(--muted-foreground)_40%,transparent)]";
  }
}

export interface PageOutlineNavProps {
  blocks: Block[];
  scrollContainer?: HTMLElement | null;
  language?: string;
  /** Parked (a slim handle) or open over the prose. Owned by `PageReader`. */
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

export default function PageOutlineNav({
  blocks,
  scrollContainer,
  language: _language,
  collapsed,
  onCollapsedChange,
}: PageOutlineNavProps) {
  const { t } = useTranslation();
  const headerText = t("On this page");
  const collapseTip = t("Hide outline");
  const expandTip = t("Show outline");

  /**
   * Parked unless the reader opens it, and the choice is theirs for the
   * session.
   *
   * The panel floats over the right edge of the prose, and the prose is
   * centred at 78ch — so on anything narrower than a very wide window it
   * opened straight on top of the paragraph being read, unasked, on every
   * chapter. A 24px handle is affordance enough. The state is owned by
   * `PageReader` rather than here, because this component remounts on every
   * chapter change and a preference that forgets itself each page is not a
   * preference.
   */
  const setOutlineCollapsed = onCollapsedChange;

  // Track which block is currently in view for active highlight.
  const [activeId, setActiveId] = useState<string | null>(null);
  const visibleBlocks = useMemo(
    () => blocks.filter((b) => b.status !== "hidden"),
    [blocks],
  );

  useEffect(() => {
    if (!scrollContainer || visibleBlocks.length === 0) return;
    const ids = visibleBlocks.map((b) => `block-${b.id}`);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the entry closest to the top of the viewport that is intersecting.
        const intersecting = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (intersecting.length > 0) {
          const id = intersecting[0].target.id.replace(/^block-/, "");
          setActiveId(id);
        }
      },
      {
        root: scrollContainer,
        rootMargin: "-20% 0px -65% 0px",
        threshold: 0,
      },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scrollContainer, visibleBlocks]);

  const handleJump = (blockId: string) => {
    const el = document.getElementById(`block-${blockId}`);
    if (!el) return;
    setActiveId(blockId);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (visibleBlocks.length === 0) return null;

  // Smooth easing tuned to feel natural — same curve framer-motion uses for
  // its `easeOut` token, just expressed as a CSS bezier.
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <div
      className="pointer-events-none absolute right-0 top-1/2 z-20 -translate-y-1/2"
      style={{ transition: `transform 320ms ${EASE}` }}
    >
      {/* Single morphing card. Width / border-radius / x-translate transition
          between slim-handle and full-nav, while the inner nav drives the
          card's height naturally via max-height (so it never balloons past
          its own content). */}
      <div
        className={[
          "pointer-events-auto relative overflow-hidden border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_85%,transparent)] shadow-md backdrop-blur",
          collapsed ? "w-6 rounded-l-xs border-r-0" : "w-56 rounded-lg",
        ].join(" ")}
        style={{
          transition: [
            `width 320ms ${EASE}`,
            `border-radius 320ms ${EASE}`,
            `transform 320ms ${EASE}`,
            `box-shadow 200ms ease-out`,
          ].join(", "),
          transform: collapsed ? "translateX(0)" : "translateX(-12px)",
        }}
      >
        {/* ── Expanded content: full outline list. Stays in flow so its
            height drives the parent card; collapses to 64px (matches
            handle height) via max-height when hidden. The fixed inner
            width keeps content laid out during the width transition; the
            parent overflow:hidden clips it cleanly. */}
        <nav
          aria-label={headerText}
          aria-hidden={collapsed}
          // Not just aria-hidden: a collapsed panel still holds one button per
          // block, and without `inert` Tab lands inside something invisible.
          // Mirrors the parked-drawer treatment in AppShell.
          inert={collapsed ? true : undefined}
          className={[
            "flex w-56 flex-col text-[12.5px]",
            collapsed ? "pointer-events-none" : "pointer-events-auto",
          ].join(" ")}
          style={{
            maxHeight: collapsed ? "64px" : "min(70vh, 520px)",
            opacity: collapsed ? 0 : 1,
            transform: collapsed ? "translateX(8px)" : "translateX(0)",
            transition: collapsed
              ? `max-height 320ms ${EASE}, opacity 140ms ease-out, transform 220ms ${EASE}`
              : `max-height 320ms ${EASE}, opacity 220ms ease-out 100ms, transform 320ms ${EASE} 60ms`,
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted-foreground)]">
              <Layers className="h-3 w-3" />
              <span>{headerText}</span>
            </div>
            <Tooltip label={collapseTip}>
              <button
                type="button"
                onClick={() => setOutlineCollapsed(true)}
                aria-label={collapseTip}
                className="rounded-xs p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--background)] hover:text-[var(--foreground)]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          </div>

          <ol className="flex-1 overflow-y-auto px-1.5 py-1.5">
            {visibleBlocks.map((block, idx) => {
              const Icon = TYPE_ICON[block.type] || FileText;
              const fallbackLabel = t(TYPE_LABEL_EN[block.type] || block.type);
              const label = shortLabel(block, fallbackLabel);
              const isActive = block.id === activeId;
              const isError = block.status === "error";
              const isLoading =
                block.status === "pending" || block.status === "generating";

              return (
                <li key={block.id} className="[&>span]:w-full">
                  <Tooltip label={`${fallbackLabel} · ${label}`}>
                    <button
                    type="button"
                    onClick={() => handleJump(block.id)}
                    className={[
                      "group flex w-full items-center gap-2 rounded-xs px-2 py-1.5 text-left transition-colors duration-150",
                      isActive
                        ? "bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] text-[var(--foreground)]"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--background)] hover:text-[var(--foreground)]",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "shrink-0 transition-colors",
                        isActive
                          ? "text-[var(--primary)]"
                          : "text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]",
                      ].join(" ")}
                    >
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isError ? (
                        <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                      ) : (
                        <Icon className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="shrink-0 text-[12px] tabular-nums text-[var(--muted-foreground)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate">{label}</span>
                    </span>
                    <span
                      className={[
                        "shrink-0 h-1.5 w-1.5 rounded-full",
                        statusDotClass(block.status),
                      ].join(" ")}
                    />
                    </button>
                  </Tooltip>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* ── Collapsed handle: chevron-only button overlays the same card  */}
        <div
          className={[
            "absolute inset-0 [&>span]:h-full [&>span]:w-full",
            collapsed ? "pointer-events-auto" : "pointer-events-none",
          ].join(" ")}
        >
          <Tooltip label={expandTip} suppressed={!collapsed}>
            <button
              type="button"
              onClick={() => setOutlineCollapsed(false)}
              aria-label={expandTip}
              aria-hidden={!collapsed}
              tabIndex={collapsed ? 0 : -1}
              className="group flex h-full w-full items-center justify-center text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
              style={{
                opacity: collapsed ? 1 : 0,
                transform: collapsed ? "translateX(0)" : "translateX(-6px)",
                transition: collapsed
                  ? `opacity 220ms ease-out 120ms, transform 320ms ${EASE} 80ms`
                  : `opacity 140ms ease-out, transform 220ms ${EASE}`,
              }}
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180 transition-transform duration-200 group-hover:-translate-x-0.5" />
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
