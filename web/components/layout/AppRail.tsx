"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useAuthStatus } from "@/hooks/useAuthStatus";
import { assetPath } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { NavItem } from "./NavItem";
import { DESTINATIONS, RAIL_FOOT, RAIL_GROUPS, STUDY_WAYS, areaFor, type DestinationKey } from "./nav-model";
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
  const due = usePracticeDue(pathname);
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const ways = useVisibleWays();
  const visible = (key: DestinationKey) => !DESTINATIONS[key].adminOnly || (authEnabled && isAdmin);
  const item = (key: DestinationKey) => (
    <li key={key}>
      <NavItem
        entry={DESTINATIONS[key]}
        active={area?.key === key}
        layout={compact ? "compact" : "rail"}
        badge={key === "practice" && due > 0 ? due : undefined}
        onNavigate={(event) => {
          if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) onNavigate?.();
        }}
      />
    </li>
  );
  const toggleLabel = t(compact ? "Expand sidebar" : "Collapse sidebar") as string;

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
