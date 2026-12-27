"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLayoutEffect, useRef, type MouseEventHandler } from "react";

import { useAuthStatus } from "@/hooks/useAuthStatus";
import { assetPath } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { AccountMenu } from "./AccountMenu";
import { useAreaAccess } from "./area-access";
import { NavItem } from "./NavItem";
import { DESTINATIONS, RAIL_GROUPS, areaFor, type DestinationKey } from "./nav-model";
import { usePracticeDue } from "./shell-state";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

/** Slides the selected item's panel to the new entry; the item itself never moves. */
function useRailInk(key: string) {
  const nav = useRef<HTMLElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = nav.current;
    const mark = ink.current;
    if (!box || !mark) return;
    const place = () => {
      const item = box.querySelector<HTMLElement>('[aria-current="page"]');
      mark.hidden = !item;
      if (!item) return;
      const from = box.getBoundingClientRect();
      const to = item.getBoundingClientRect();
      Object.assign(mark.style, {
        transform: `translate(${to.left - from.left}px, ${to.top - from.top + box.scrollTop}px)`,
        width: `${to.width}px`,
        height: `${to.height}px`,
      });
    };
    place();
    // The first placement must not slide in from the corner.
    const frame = requestAnimationFrame(() => mark.setAttribute("data-ready", ""));
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    watch?.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      watch?.disconnect();
    };
  }, [key]);
  return { nav, ink };
}

/**
 * The left rail (docs/design/spec/navigation-and-layout.md §2): one entry per
 * thing the learner came to do, in groups. `compact` folds it to icons —
 * while something is being studied, or when the learner asked for it.
 */
export function AppRail({
  compact,
  canExpand,
  onToggle,
  onNavigate,
}: {
  compact: boolean;
  /** False while something is being studied, where the rail always stays folded. */
  canExpand: boolean;
  onToggle?: () => void;
  /** Set inside the phone drawer: following a link closes it. */
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const area = areaFor(pathname);
  const due = usePracticeDue(pathname);
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const { landing, hidden } = useAreaAccess();
  const { nav, ink } = useRailInk(`${area?.key}:${compact}:${isAdmin}`);
  const visible = (key: DestinationKey) =>
    !hidden.includes(key) && (!DESTINATIONS[key].adminOnly || (authEnabled && isAdmin));
  const groups = RAIL_GROUPS.map((group) => ({ ...group, items: group.items.filter(visible) })).filter((group) => group.items.length);
  const anyLocked = groups.some((group) => group.items.some((key) => !landing(key)));
  const navigate: MouseEventHandler<HTMLAnchorElement> = (event) => {
    if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) onNavigate?.();
  };
  const item = (key: DestinationKey) => (
    <li key={key}>
      <NavItem
        entry={DESTINATIONS[key]}
        href={landing(key)}
        active={area?.key === key}
        layout={compact ? "compact" : "rail"}
        badge={key === "practice" && due > 0 ? due : undefined}
        onNavigate={navigate}
      />
    </li>
  );
  const toggleLabel = t(compact ? "Expand sidebar" : "Collapse sidebar") as string;

  return (
    <aside
      data-compact={compact || undefined}
      className={`dt-rail flex h-full shrink-0 flex-col border-r border-[var(--border-soft)] bg-[var(--sidebar)] ${
        compact ? "w-16" : "w-[232px] max-md:w-[272px]"
      }`}
    >
      <div className={`flex h-14 shrink-0 items-center ${compact ? "justify-center" : "gap-2 px-[18px]"}`}>
        <Link href="/start" prefetch={false} aria-label="DeepTutor" className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-80">
          <Image src={assetPath("/logo.png")} alt="" width={24} height={24} className="h-6 w-6 shrink-0" priority />
          {compact ? null : (
            <span className="truncate text-[17px] font-bold tracking-[-0.015em] text-[var(--foreground)]">
              Deep<span className="text-[var(--primary)]">Tutor</span>
            </span>
          )}
        </Link>
        {onNavigate ? (
          <button type="button" onClick={onNavigate} aria-label={t("Close") as string}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-sm text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] md:hidden">
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className={`shrink-0 empty:hidden ${compact ? "flex justify-center" : "px-2.5 pb-1"}`}>
        <WorkspaceSwitcher compact={compact} />
      </div>

      <nav ref={nav} aria-label={t("Main navigation") as string}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 pt-1.5">
        <span ref={ink} hidden aria-hidden="true" className="dt-rail-ink" />
        {groups.map((group) => (
          <div key={group.id} className="mt-4 first:mt-1">
            {compact ? (
              <span aria-hidden="true" className="mx-auto mb-1.5 block h-px w-[18px] bg-[var(--border)]" />
            ) : (
              <h2 className="flex h-6 items-center px-2.5 text-[12px] font-medium text-[var(--muted-foreground)]">{t(group.label)}</h2>
            )}
            <ul className={compact ? "flex flex-col items-center" : ""}>{group.items.map(item)}</ul>
          </div>
        ))}
      </nav>

      {anyLocked && !compact ? (
        <div role="note" data-testid="rail-locked-note"
          className="mx-2.5 mb-2 rounded-sm border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-2 text-[12px] leading-relaxed text-[var(--ink-secondary)]">
          <p className="mb-0.5 flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
            <Lock size={12} strokeWidth={1.8} aria-hidden="true" className="text-[var(--primary)]" />
            {t("AI features are not on yet")}
          </p>
          {t("Entries with a lock use AI. They open once an administrator turns it on for your account; the learning market and your notes work now.")}
        </div>
      ) : null}

      <div className={`flex shrink-0 flex-col gap-1 border-t border-[var(--border-soft)] p-2.5 ${compact ? "items-center" : ""}`}>
        <NavItem entry={DESTINATIONS.settings} active={area?.key === "settings"} layout={compact ? "compact" : "rail"} onNavigate={navigate} />
        {canExpand && onToggle ? (
          compact ? (
            <Tooltip label={toggleLabel} side="right">
              <button type="button" onClick={onToggle} aria-label={toggleLabel} aria-pressed="true" className="dt-nav-item flex h-[38px] w-11 items-center justify-center rounded-sm">
                <PanelLeftOpen size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : (
            <button type="button" onClick={onToggle} aria-pressed="false" className="dt-nav-item flex h-[38px] w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-[14px] font-medium">
              <PanelLeftClose size={16} strokeWidth={1.8} aria-hidden="true" />
              {toggleLabel}
            </button>
          )
        ) : null}
        <AccountMenu placement="rail" compact={compact} />
      </div>
    </aside>
  );
}
