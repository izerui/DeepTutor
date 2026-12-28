"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { UnderTabs } from "@/components/layout/AreaTabs";
import { PAGE_TITLE_CLASS } from "@/components/layout/FeaturePage";
import { listReviewQueue } from "@/lib/catalog-api";
import { PageTitle, usePageName } from "@/components/layout/PageTitle";

/** Fired after a review decision so the pending count on the review tab refreshes. */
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
  pending?: boolean;
}

/** The administration, in order: review, accounts, classification, AI limit, models. */
export const ADMIN_ITEMS: AdminItem[] = [
  { href: "/admin/review", match: "/admin/review", label: "Listing review", pending: true },
  { href: "/admin/users", match: "/admin/users", label: "User Management" },
  { href: "/admin/catalog", match: "/admin/catalog", label: "Classification and tags" },
  { href: "/admin/quota", match: "/admin/quota", label: "AI usage limit" },
  { href: "/settings/llm", match: "/settings/llm", label: "Models and settings" },
];

/** Title row of every administration page: one name, the page's actions, and the pages as tabs. */
export function AdminNav({ refresh = 0, action, description }: { refresh?: number; action?: ReactNode; description?: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "";
  const pending = usePendingReviews(refresh);
  // Every tab shows the same heading, so the browser tab says which one this is.
  const here = ADMIN_ITEMS.find((item) => pathname.startsWith(item.match));
  usePageName(here ? (t(here.label) as string) : null);
  useEffect(() => {
    if (refresh) window.dispatchEvent(new Event(ADMIN_REVIEWS_CHANGED_EVENT));
  }, [refresh]);
  return (
    <div className="dt-area-head mb-4">
      <header data-page-header className="dt-page-header flex min-w-0 flex-col gap-3">
        <PageTitle silent className={PAGE_TITLE_CLASS}>{t("Platform admin")}</PageTitle>
        {action ? <div data-page-actions className="flex min-w-0 flex-wrap items-center gap-2">{action}</div> : null}
      </header>
      <UnderTabs
        label={t("Administration")}
        className="mt-4"
        items={ADMIN_ITEMS.map((item) => ({
          key: item.href,
          label: t(item.label),
          href: item.href,
          count: item.pending ? pending || null : null,
          active: pathname.startsWith(item.match),
        }))}
      />
      {description ? <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">{description}</p> : null}
    </div>
  );
}
