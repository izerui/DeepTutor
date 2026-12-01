"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LayoutGrid } from "lucide-react";
import { useCapabilityFilter } from "@/features/capabilities/useCapabilityCatalog";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { scopedUrl } from "@/lib/workspace-scope";
import {
  AdminOnlyBadge,
  DASHBOARD_GROUPS,
  useSpaceCounts,
  visibleGroups,
} from "./SpaceDashboard";

/** Grouped section rail of the Learning Space (2026-12 redesign): the same
 * entries as the dashboard, with the current section as a white pill. */
export default function SpaceSideNav({ className = "" }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const pathname = usePathname() ?? "";
  const zh = i18n.language?.toLowerCase().startsWith("zh");
  const capabilityAvailable = useCapabilityFilter();
  const { isAdmin } = useAuthStatus();
  const counts = useSpaceCounts();
  const groups = useMemo(
    () => visibleGroups(DASHBOARD_GROUPS, capabilityAvailable, isAdmin),
    [capabilityAvailable, isAdmin],
  );
  const itemClass = (active: boolean) =>
    `flex h-10 w-full items-center gap-2.5 rounded-xl border px-3 text-left text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
      active
        ? "border-[var(--border)] bg-[var(--card)] font-semibold text-[var(--foreground)]"
        : "border-transparent text-[color-mix(in_srgb,var(--foreground)_80%,transparent)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
    }`;

  return (
    <nav
      aria-label={t("Learning Space")}
      className={`w-[228px] shrink-0 flex-col overflow-y-auto border-r border-[var(--border)] px-3 py-[18px] ${className}`}
    >
      <Link
        href="/space"
        aria-current={pathname === "/space" ? "page" : undefined}
        className={itemClass(pathname === "/space")}
      >
        <LayoutGrid size={16} strokeWidth={1.7} className="shrink-0" />
        {t("Overview")}
      </Link>
      {groups.map((group) => (
        <div key={group.label.en} className="mt-3">
          <div className="px-3 pb-1.5 pt-1 text-[12px] text-[var(--muted-foreground)]">
            {zh ? group.label.zh : t(group.label.en)}
          </div>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.key}>
                  <Link
                    href={item.key === "journal" ? scopedUrl(item.href) : item.href}
                    aria-current={active ? "page" : undefined}
                    className={itemClass(active)}
                  >
                    <Icon size={16} strokeWidth={1.7} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      {zh ? item.title.zh : t(item.title.en)}
                    </span>
                    {item.adminOnly ? <AdminOnlyBadge className="px-1.5" /> : null}
                    {/* The admin badge takes the count's place: the row is too narrow
                        for both, and the prototype shows only the badge. */}
                    {!item.adminOnly && counts[item.key] !== undefined ? (
                      <span className="shrink-0 text-[12px] font-normal tabular-nums text-[var(--muted-foreground)]">
                        {counts[item.key]!.toLocaleString()}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
