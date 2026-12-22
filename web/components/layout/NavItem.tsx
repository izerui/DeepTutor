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
  rail: "dt-nav-item flex min-h-10 items-center gap-3 rounded-sm px-3 text-[14px] font-medium",
  compact: "dt-nav-item flex h-10 w-10 items-center justify-center rounded-sm",
  tab: "dt-nav-item flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-sm py-1.5 text-center text-[12px] font-medium",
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
  active,
  layout,
  badge,
  onNavigate,
  children,
}: {
  entry: Destination;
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
  const iconSize = layout === "tab" ? 20 : 18;
  const content = (
    <>
      <Icon size={iconSize} strokeWidth={active ? 2 : 1.7} aria-hidden="true" className="shrink-0" />
      {layout === "compact" ? null : <span className="min-w-0 flex-1 truncate">{children ?? (layout === "tab" && entry.short ? t(entry.short) : label)}</span>}
      {badge && layout !== "tab" ? (
        <span
          aria-label={t("{{count}} reviews due", { count: badge }) as string}
          className={layout === "compact"
            ? "absolute right-1 top-1 h-2 w-2 rounded-full bg-[var(--warning)]"
            : "rounded-full bg-[var(--warning-surface)] px-1.5 text-[12px] font-semibold leading-5 text-[var(--warning-foreground)]"}
        >
          {layout === "compact" ? null : badge}
        </span>
      ) : null}
    </>
  );
  const shape = `${LAYOUT[layout]} relative`;

  if (entry.requires && !has(entry.requires)) {
    return (
      <Tooltip label={t("Locked — contact your administrator to get access.") as string} side={layout === "compact" ? "right" : undefined}>
        <span aria-disabled="true" className={`${shape} cursor-not-allowed text-[var(--muted-foreground)] opacity-60`}>
          {content}
          {layout === "rail" || layout === "menu" ? <Lock size={12} strokeWidth={1.8} aria-hidden="true" /> : null}
        </span>
      </Tooltip>
    );
  }

  const link = (
    <Link
      href={entry.href}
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
