"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Cpu, Flag, LayoutGrid, Users, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { listReviewQueue } from "@/lib/catalog-api";

/** Fired after a review decision so the pending count in the admin column refreshes. */
export const ADMIN_REVIEWS_CHANGED_EVENT = "dt:admin-reviews-changed";

/** How many listings wait for review; ``null`` while unknown. */
export function usePendingReviews(refresh = 0): number | null {
  const [count, setCount] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((v) => v + 1);
    window.addEventListener(ADMIN_REVIEWS_CHANGED_EVENT, bump);
    return () => window.removeEventListener(ADMIN_REVIEWS_CHANGED_EVENT, bump);
  }, []);
  useEffect(() => {
    let alive = true;
    listReviewQueue()
      .then((rows) => alive && setCount(rows.length))
      .catch(() => alive && setCount(null));
    return () => {
      alive = false;
    };
  }, [refresh, tick]);
  return count;
}

interface AdminItem {
  href: string;
  /** Path prefix that marks the entry active. */
  match: string;
  label: string;
  icon: LucideIcon;
  pending?: boolean;
}

/** The administration, in the prototype's order: accounts, review, classification, AI limit, models. */
export const ADMIN_ITEMS: AdminItem[] = [
  { href: "/admin/users", match: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/review", match: "/admin/review", label: "Listing review", icon: Flag, pending: true },
  { href: "/admin/catalog", match: "/admin/catalog", label: "Classification and tags", icon: LayoutGrid },
  { href: "/admin/quota", match: "/admin/quota", label: "AI usage limit", icon: BarChart3 },
  { href: "/settings/llm", match: "/settings/llm", label: "Models and settings", icon: Cpu },
];

function PendingBadge({ count }: { count: number | null }) {
  if (!count) return null;
  return (
    <span className="ml-auto rounded-full bg-[var(--primary)] px-1.5 text-[12px] font-semibold text-[var(--primary-foreground)]" data-testid="pending-count">
      {count}
    </span>
  );
}

/** Desktop: the administration column on the left of every admin page. */
export function AdminSidebar() {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "";
  const pending = usePendingReviews();
  return (
    <aside className="hidden w-[232px] shrink-0 flex-col gap-0.5 border-r border-[var(--border)] px-3 py-5 md:flex" data-testid="admin-sidebar">
      <div className="px-3 pb-2 text-[12px] font-semibold text-[var(--muted-foreground)]">{t("Admin")}</div>
      <nav aria-label={t("Administration")} className="flex flex-col gap-0.5">
        {ADMIN_ITEMS.map((item) => {
          const active = pathname.startsWith(item.match);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} prefetch={false}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] transition-colors ${
                active ? "bg-[var(--accent)] font-semibold text-[var(--foreground)]" : "text-[var(--foreground)] hover:bg-[var(--secondary)]"
              }`}>
              <Icon size={16} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
              <span className="min-w-0 truncate">{t(item.label)}</span>
              {item.pending ? <PendingBadge count={pending} /> : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

/** Phones (no left column): the same entries as a segmented strip above the page. */
export function AdminNav({ refresh = 0 }: { refresh?: number }) {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "";
  const pending = usePendingReviews(refresh);
  const tab = (active: boolean) => `inline-flex items-center gap-1.5 ${segmentTabClass(active)}`;
  useEffect(() => {
    if (refresh) window.dispatchEvent(new Event(ADMIN_REVIEWS_CHANGED_EVENT));
  }, [refresh]);
  return (
    <nav aria-label={t("Administration")} className={`mb-6 md:hidden ${SEGMENT_TRACK_CLASS}`}>
      {ADMIN_ITEMS.map((item) => {
        const active = pathname.startsWith(item.match);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={tab(active)}>
            {t(item.label)}
            {item.pending ? <PendingBadge count={pending} /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
