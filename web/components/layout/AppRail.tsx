"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MouseEventHandler } from "react";

import { useAuthStatus } from "@/hooks/useAuthStatus";
import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { assetPath } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { NavItem } from "./NavItem";
import { DESTINATIONS, RAIL_CHILDREN, RAIL_FOOT, RAIL_GROUPS, STUDY_WAYS, areaFor, destinationFor, type DestinationKey } from "./nav-model";
import { PageCustomizeButton } from "@/components/customization/PageCustomizeButton";
import { usePracticeDue, useVisibleWays } from "./shell-state";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

/**
 * The left rail (spec §3): where the learner is among the areas. Three groups,
 * each destination once. `compact` folds it to icons — during level-three work,
 * or when the learner asked for it on browsing pages too.
 */
export function AppRail({
  compact,
  canExpand,
  onToggle,
  onNavigate,
}: {
  compact: boolean;
  /** False during level-three work, where the rail always stays folded. */
  canExpand: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const area = areaFor(pathname);
  const here = destinationFor(pathname);
  const due = usePracticeDue(pathname);
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const ways = useVisibleWays();
  const { has } = useCapabilityAccess();
  const visible = (key: DestinationKey) => !DESTINATIONS[key].adminOnly || (authEnabled && isAdmin);
  const navigate: MouseEventHandler<HTMLAnchorElement> = (event) => {
    if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) onNavigate?.();
  };
  const item = (key: DestinationKey) => {
    const kids = RAIL_CHILDREN[key];
    const need = DESTINATIONS[key].requires;
    const locked = need ? !has(need) : false;
    // Its pages open under it while you are in the area; a locked area keeps
    // the pages that do not need the lock reachable.
    const open = Boolean(kids && !compact && (area?.key === key || locked));
    return (
      <li key={key}>
        <NavItem
          entry={DESTINATIONS[key]}
          active={area?.key === key && !open}
          layout={compact ? "compact" : "rail"}
          badge={key === "practice" && due > 0 ? due : undefined}
          onNavigate={navigate}
        />
        {open && kids ? (
          <ul aria-label={t(DESTINATIONS[key].label) as string} data-testid={`rail-children-${key}`}
            className="mb-1 ml-[22px] mt-1 flex flex-col gap-0.5 border-l border-[var(--border-soft)] pl-2.5 [&_.dt-nav-item>svg:first-child]:hidden">
            {locked ? null : (
              <li>
                <NavItem entry={DESTINATIONS[key]} active={here?.key === key} layout="menu" onNavigate={navigate}>
                  {t("Overview")}
                </NavItem>
              </li>
            )}
            {kids.map((kid) => (
              <li key={kid}>
                <NavItem entry={DESTINATIONS[kid]} active={here?.key === kid} layout="menu" onNavigate={navigate} />
              </li>
            ))}
          </ul>
        ) : null}
      </li>
    );
  };
  const toggleLabel = t(compact ? "Expand sidebar" : "Collapse sidebar") as string;
  // One explanation for every lock in the rail, instead of a row of locks that
  // each say "contact your administrator" only on hover.
  const railKeys = [...RAIL_GROUPS.flatMap((group) => (group.id === "ways" ? ways : group.items)), ...RAIL_FOOT];
  const anyLocked = railKeys.some((key) => {
    const need = DESTINATIONS[key].requires;
    return need ? !has(need) : false;
  });

  return (
    <aside
      data-compact={compact || undefined}
      className={`dt-rail flex h-full shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-[var(--border-soft)] bg-[var(--surface-subtle)] ${
        compact ? "w-[60px] items-center px-2.5" : "w-[208px] px-3.5"
      }`}
    >
      <div className={`flex min-h-16 shrink-0 items-center ${compact ? "justify-center" : "gap-2 px-1.5"}`}>
        <Link href="/start" prefetch={false} aria-label="DeepTutor" className="flex min-w-0 items-center gap-2.5">
          <Image src={assetPath("/logo.png")} alt="" width={28} height={28} className="h-7 w-7 shrink-0" priority />
          {compact ? null : <span className="truncate text-[18px] font-semibold text-[var(--foreground)]">DeepTutor</span>}
        </Link>
        {!compact && canExpand && onToggle ? (
          <Tooltip label={toggleLabel}>
            <button
              type="button"
              onClick={onToggle}
              aria-label={toggleLabel}
              className="ml-auto flex h-8 w-8 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] max-md:hidden"
            >
              <PanelLeftClose size={16} strokeWidth={1.7} />
            </button>
          </Tooltip>
        ) : null}
      </div>

      <div className={`mb-5 mt-1 shrink-0 ${compact ? "" : "w-full"}`}>
        <WorkspaceSwitcher compact={compact} />
      </div>

      <nav aria-label={t("Main navigation") as string} className="flex w-full flex-col">
        {RAIL_GROUPS.map((group, index) => (
          <div
            key={group.id}
            className={index ? `mt-4 border-t border-[var(--border-soft)] pt-4 ${compact ? "flex flex-col items-center" : ""}` : compact ? "flex flex-col items-center" : ""}
          >
            {group.label && !compact ? (
              <div className="mb-1.5 flex items-center justify-between gap-2 pl-3">
                <h2 className="text-[12px] font-medium text-[var(--muted-foreground)]">{t(group.label)}</h2>
                {group.id === "ways" ? <PageCustomizeButton page="learning" compact learningKinds={[...STUDY_WAYS]} /> : null}
              </div>
            ) : null}
            <ul className={`flex flex-col gap-1 ${compact ? "items-center" : ""}`}>
              {(group.id === "ways" ? ways : group.items).map(item)}
            </ul>
          </div>
        ))}
      </nav>

      {anyLocked && !compact ? (
        <div role="note" data-testid="rail-locked-note"
          className="mt-5 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-3 py-2.5 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
          <p className="mb-0.5 flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
            <Lock size={12} strokeWidth={1.8} aria-hidden="true" />
            {t("AI features are not on yet")}
          </p>
          {t("Entries with a lock use AI. They open once an administrator turns it on for your account; the learning market and your notes work now.")}
        </div>
      ) : null}

      <ul className={`mt-auto flex w-full flex-col gap-1 pb-3.5 pt-6 ${compact ? "items-center" : ""}`}>
        {RAIL_FOOT.filter(visible).map(item)}
        {compact && canExpand && onToggle ? (
          <li>
            <Tooltip label={toggleLabel} side="right">
              <button
                type="button"
                onClick={onToggle}
                aria-label={toggleLabel}
                className="flex h-10 w-10 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              >
                <PanelLeftOpen size={16} strokeWidth={1.7} />
              </button>
            </Tooltip>
          </li>
        ) : null}
      </ul>
    </aside>
  );
}
