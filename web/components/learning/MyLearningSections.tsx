"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { MyListings } from "@/components/catalog/MyListings";
import { kindLabel, studyHref } from "@/components/catalog/catalog-format";
import { DeskSection } from "@/components/home/DeskSections";
import { pageGridClass } from "@/components/layout/FeaturePage";
import { MASTERY_HOME } from "@/lib/learning-routes";
import type { JoinedItem } from "@/lib/tasks-api";
import { getWorkbench, type Workbench } from "@/lib/workbench-api";

const card =
  "dt-lift block min-w-0 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-4 text-left";

/** Traceability #6: what one joined from the learning market; each opens where it is studied. */
export function JoinedSection({ items }: { items: JoinedItem[] }) {
  const { t } = useTranslation();
  if (!items.length) return null;
  return (
    <DeskSection id="home-joined" title={t("What I joined")} more={{ href: "/market", label: t("Learning market") as string }}>
      <div className={pageGridClass(4)}>
        {items.map((item) => (
          <Link key={`${item.kind}:${item.id}`} href={studyHref(item.study)} className={card}>
            <span className="block truncate text-[14px] font-medium">{item.title}</span>
            <span className="text-[12px] text-[var(--muted-foreground)]">{kindLabel(item.kind, t)}</span>
          </Link>
        ))}
      </div>
    </DeskSection>
  );
}

const SENT_KIND: Record<string, string> = {
  task: "Lesson",
  practice_set: "Practice set",
  course: "Course",
  mastery_path: "Mastery Path",
};
const sentHref = (kind: string, id: string) =>
  kind === "task" ? `/tasks?task=${encodeURIComponent(id)}`
    : kind === "practice_set" ? `/practice-sets?set=${encodeURIComponent(id)}`
      : kind === "course" ? "/tasks?tab=courses" : MASTERY_HOME;

/**
 * What one made for others and how far its learners are (spec 2026-11-05:
 * authorship is a relation to content, not a role), with the market listings
 * beneath.
 */
export function PublishedSection() {
  const { t } = useTranslation();
  const [board, setBoard] = useState<Workbench | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getWorkbench().then(setBoard).catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
  }, [t]);
  if (error) return <p role="alert" className="text-[12px] text-destructive">{error}</p>;
  if (!board) return <div aria-busy="true" className="h-24 animate-pulse rounded-lg bg-[var(--muted)]" />;
  const sent = board.sent ?? [];
  return (
    <DeskSection id="wb-sent" title={t("What I published")} testId="home-sent">
      {sent.length === 0 ? (
        <p className="text-[14px] text-[var(--muted-foreground)]">{t("Nothing published yet.")}</p>
      ) : (
        <ul className="mb-6 divide-y divide-[var(--border-soft)] border-y border-[var(--border-soft)]">
          {sent.map((item) => (
            <li key={`${item.kind}:${item.id}`}>
              <Link href={sentHref(item.kind, item.id)} className="flex min-h-12 items-center gap-3 px-1 text-[14px] hover:bg-[var(--surface-hover)]">
                <span className="w-24 shrink-0 text-[12px] text-[var(--muted-foreground)]">{t(SENT_KIND[item.kind])}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                {item.done === null ? (
                  <span className="text-[12px] text-[var(--muted-foreground)]">
                    {item.kind === "course" ? t("{{count}} lessons", { count: item.total }) : t("{{count}} learners", { count: item.total })}
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-[12px] text-[var(--muted-foreground)]">
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--muted)]">
                      <span className="block h-full bg-[var(--primary)]" style={{ width: `${item.total ? Math.round((100 * item.done) / item.total) : 0}%` }} />
                    </span>
                    {t("{{done}} / {{total}} done", { done: item.done, total: item.total })}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <MyListings />
    </DeskSection>
  );
}
