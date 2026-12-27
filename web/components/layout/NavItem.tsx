"use client";

import Link, { useLinkStatus } from "next/link";
import { useState, type MouseEventHandler, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import Tooltip from "@/shared/ui/Tooltip";
import type { Destination } from "./nav-model";

function PendingNavigation() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden="true" className="dt-navigation-pending" /> : null;
}

export type NavItemLayout = "rail" | "compact" | "tab" | "menu";

const LAYOUT: Record<NavItemLayout, string> = {
  rail: "dt-nav-item flex h-[38px] items-center gap-2.5 whitespace-nowrap rounded-sm px-2.5 text-[14px] font-medium max-rail:h-11",
  compact: "dt-nav-item flex h-[38px] w-11 items-center justify-center rounded-sm",
  tab: "dt-nav-item flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-sm text-center text-[12px] font-medium",
  menu: "dt-nav-item flex min-h-9 items-center gap-2.5 rounded-sm px-2.5 text-[14px]",
};

/**
 * One destination as a link, in any of the shell's layouts. Prefetches only
 * on intent (the rail would otherwise warm a dozen routes on every page),
 * shows the navigation-pending line while the next route loads, and renders
 * a locked entry when the account lacks the capability it needs.
 */
export function NavItem({
  entry,
  href = entry.href,
  active,
  layout,
  badge,
  onNavigate,
  children,
}: {
  entry: Destination;
  /** Where it leads, when that depends on the account; null locks the entry. */
  href?: string | null;
  active: boolean;
  layout: NavItemLayout;
  badge?: number;
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { has } = useCapabilityAccess();
  const [intent, setIntent] = useState(false);
  const label = t(entry.label) as string;
  const Icon = entry.icon;
  const iconSize = layout === "tab" ? 20 : 16;
  const content = (
    <>
      <Icon size={iconSize} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
      {layout === "compact" ? null : <span className={layout === "tab" ? "max-w-full truncate px-0.5" : "min-w-0 flex-1 truncate"}>{children ?? label}</span>}
      {badge ? (
        <span
          aria-label={t("{{count}} reviews due", { count: badge }) as string}
          className={layout === "compact"
            ? "absolute right-1.5 top-1.5 h-[7px] w-[7px] rounded-full bg-[var(--primary)]"
            : `min-w-5 rounded-full bg-[var(--primary)] px-1.5 text-center text-[12px] font-medium leading-5 text-[var(--primary-foreground)] ${layout === "tab" ? "absolute left-1/2 top-1 ml-1.5 !min-w-4 !px-1 !leading-4" : ""}`}
        >
          {layout === "compact" ? null : badge}
        </span>
      ) : null}
    </>
  );
  const shape = `${LAYOUT[layout]} relative`;

  if (href === null || (entry.requires && !has(entry.requires) && href === entry.href)) {
    return (
      <Tooltip label={t("Locked — contact your administrator to get access.") as string} side={layout === "compact" ? "right" : undefined} className={layout === "tab" ? "flex min-w-0 flex-1" : undefined}>
        <span aria-disabled="true" className={`${shape} cursor-not-allowed text-[var(--muted-foreground)] opacity-60`}>
          {content}
          {layout === "rail" || layout === "menu" ? <Lock size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
        </span>
      </Tooltip>
    );
  }

  const link = (
    <Link
      href={href}
      prefetch={intent ? null : false}
      onMouseEnter={() => setIntent(true)}
      onFocus={() => setIntent(true)}
      onTouchStart={() => setIntent(true)}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={layout === "compact" ? label : undefined}
      className={shape}
    >
      {content}
      <PendingNavigation />
    </Link>
  );
  return layout === "compact" ? <Tooltip label={label} side="right">{link}</Tooltip> : link;
}
