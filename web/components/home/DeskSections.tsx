"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { authorLabel, itemHref, kindLabel } from "@/components/catalog/catalog-format";
import { formatWhen } from "@/components/tasks/task-format";
import { PAGE_SECTION_TITLE_CLASS, pageGridClass } from "@/components/layout/FeaturePage";
import { listUpdatedFavorites, type CatalogEntry, type HomeAnnouncement } from "@/lib/catalog-api";

export type DeskMarketItem = Pick<CatalogEntry, "kind" | "id" | "title" | "author" | "author_role">;

/** One desk section: a title, an optional "see all" link on the right, then its content. */
export function DeskSection({
  id,
  title,
  more,
  children,
  testId,
}: {
  id: string;
  title: ReactNode;
  more?: { href: string; label: string };
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section aria-labelledby={id} data-testid={testId ?? id} className="min-w-0">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className={PAGE_SECTION_TITLE_CLASS}>{title}</h2>
        {more ? (
          <Link href={more.href} prefetch={false} className="inline-flex items-center gap-1 text-[14px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            {more.label}
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** Where an announcement's item opens for a learner: the course, or the path's intro. */
export function announcementHref(item: HomeAnnouncement): string | null {
  if (!item.item_id) return null;
  if (item.kind === "course") return `/tasks?course=${encodeURIComponent(item.item_id)}`;
  if (item.kind === "mastery_path") return itemHref("mastery_path", item.item_id);
  return null;
}

/** Platform batch 3 §3: the newest announcements of the courses and paths one joined. */
export function HomeAnnouncements({ items }: { items: HomeAnnouncement[] }) {
  const { t } = useTranslation();
  if (!items.length) return null;
  return (
    <DeskSection id="home-announcements" title={t("Announcements")}>
      <ul className="divide-y divide-[var(--border-soft)] border-y border-[var(--border-soft)]">
        {items.map((item) => {
          const title = item.item_title || item.class_name || "";
          const href = announcementHref(item);
          return (
            <li key={item.id} className="py-3 text-[14px]">
              <p className="whitespace-pre-line text-[var(--foreground)]">{item.text}</p>
              <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                {href ? <Link href={href} className="text-[var(--primary)] hover:underline">{title}</Link> : title}
                {" · "}{item.author || t("Former author")} · {formatWhen(item.created_at)}
              </p>
            </li>
          );
        })}
      </ul>
    </DeskSection>
  );
}

function MarketCards({ id, title, items }: { id: string; title: string; items: DeskMarketItem[] }) {
  const { t } = useTranslation();
  return (
    <DeskSection id={id} title={title} more={{ href: "/market", label: t("Learning market") as string }}>
      <div className={pageGridClass(3)}>
        {items.map((item) => (
          <Link
            key={`${item.kind}:${item.id}`}
            href={itemHref(item.kind, item.id)}
            className="dt-lift block min-w-0 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-4"
          >
            <span className="text-[12px] text-[var(--muted-foreground)]">{kindLabel(item.kind, t)}</span>
            <span className="mt-1 block truncate text-[14px] font-medium">{item.title}</span>
            <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{authorLabel(item, t)}</span>
          </Link>
        ))}
      </div>
    </DeskSection>
  );
}

/** What most people learn (spec 2026-11-06 §3), hidden when empty. */
export function PopularRow({ popular }: { popular: DeskMarketItem[] }) {
  const { t } = useTranslation();
  if (popular.length === 0) return null;
  return <MarketCards id="home-popular" title={t("Most popular")} items={popular.slice(0, 6)} />;
}

/** Spec 2026-11-11 §7: favorites whose content changed since one last looked; hidden when none. */
export function FavoriteUpdates() {
  const { t } = useTranslation();
  const [items, setItems] = useState<DeskMarketItem[]>([]);
  useEffect(() => {
    let alive = true;
    listUpdatedFavorites()
      .then((next) => alive && setItems(next))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);
  if (items.length === 0) return null;
  return <MarketCards id="home-favorite-updates" title={t("Favorites with updates")} items={items.slice(0, 6)} />;
}
