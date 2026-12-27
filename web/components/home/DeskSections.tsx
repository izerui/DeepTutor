"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { authorLabel, itemHref, kindLabel } from "@/components/catalog/catalog-format";
import { formatWhen } from "@/components/tasks/task-format";
import { Panel } from "@/shared/ui/Panel";
import { listUpdatedFavorites, type CatalogEntry, type HomeAnnouncement } from "@/lib/catalog-api";

export type DeskMarketItem = Pick<CatalogEntry, "kind" | "id" | "title" | "author" | "author_role">;

/** One section: a panel with a title and an optional link to the whole list. */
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
    <Panel flush headingId={id} data-testid={testId ?? id} title={title}
      action={more ? <Link href={more.href} prefetch={false} className="dt-link">{more.label}</Link> : undefined}>
      <div className="mt-3">{children}</div>
    </Panel>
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
      <ul className="divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
        {items.map((item) => {
          const title = item.item_title || item.class_name || "";
          const href = announcementHref(item);
          return (
            <li key={item.id} className="px-5 py-3 text-[14px]">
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
      <ul className="divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
        {items.map((item) => (
          <li key={`${item.kind}:${item.id}`}>
            <Link href={itemHref(item.kind, item.id)} className="flex min-h-12 items-center gap-3 px-5 py-2 transition-colors hover:bg-[var(--surface-hover)]">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{item.title}</span>
                <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{authorLabel(item, t)}</span>
              </span>
              <span className="dt-tag inline-flex h-[22px] items-center bg-[var(--muted)] px-2 text-[12px] font-medium">{kindLabel(item.kind, t)}</span>
            </Link>
          </li>
        ))}
      </ul>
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
