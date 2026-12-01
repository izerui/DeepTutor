"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TutorFace, faceForKey, type TutorFaceKind } from "@/components/common/TutorFace";
import { masteryTopicRoute, practiceRoute } from "@/lib/learning-routes";
import { getPracticeSummary, type PracticeSummary } from "@/lib/practice-api";
import type { AssignedTask } from "@/lib/tasks-api";

interface MinePath {
  path_id: string;
  name: string;
  mastered: number;
  total: number;
}

interface TodayRow {
  key: string;
  face: TutorFaceKind;
  title: string;
  detail: string;
  tone: "warn" | "bad" | "plain";
  href: string;
}

const toneText: Record<TodayRow["tone"], string> = {
  warn: "text-[var(--warning-foreground)]",
  bad: "text-[var(--destructive)]",
  plain: "text-[var(--muted-foreground)]",
};

/**
 * "What to do today": due reviews first, then questions still wrong, then
 * open lessons from joined courses, then mastery paths to continue — the same
 * order the subject page recommends. Hidden sources are skipped, never faked.
 */
export default function HomeToday({
  assigned,
  mine,
}: {
  assigned: AssignedTask[];
  mine: MinePath[];
}) {
  const { t } = useTranslation();
  const [summary, setSummary] = useState<PracticeSummary | null>(null);

  useEffect(() => {
    let alive = true;
    getPracticeSummary("", "*")
      .then((next) => alive && setSummary(next))
      .catch(() => alive && setSummary(null));
    return () => {
      alive = false;
    };
  }, []);

  const rows: TodayRow[] = [];
  const due = summary?.due ?? 0;
  const wrong = summary?.open_mistakes ?? 0;
  const practiceHref = practiceRoute(undefined, "");
  if (due > 0) {
    rows.push({
      key: "due",
      face: "quiz",
      title: t("{{count}} reviews due", { count: due }) as string,
      detail: t("Practice") as string,
      tone: "warn",
      href: practiceHref,
    });
  }
  if (wrong > 0) {
    rows.push({
      key: "wrong",
      face: "solve",
      title: t("{{count}} questions still wrong", { count: wrong }) as string,
      detail: t("Practice") as string,
      tone: "bad",
      href: practiceHref,
    });
  }
  const openLessons = assigned.filter((task) => task.state !== "completed" && task.state !== "closed");
  if (openLessons.length > 0) {
    rows.push({
      key: "lessons",
      face: "guide",
      title: openLessons[0].title,
      detail: `${t("From my courses")} · ${t("{{count}} lessons", { count: openLessons.length })}`,
      tone: "plain",
      href: "#home-assigned",
    });
  }
  for (const path of mine.filter((item) => item.total > 0 && item.mastered < item.total).slice(0, 2)) {
    rows.push({
      key: `path:${path.path_id}`,
      face: faceForKey(path.path_id),
      title: path.name,
      detail: t("{{mastered}} / {{total}} mastered", { mastered: path.mastered, total: path.total }) as string,
      tone: "plain",
      href: masteryTopicRoute(path.path_id, ""),
    });
  }

  return (
    <section
      aria-labelledby="home-today"
      className="rounded-[24px] bg-[var(--secondary)] px-6 py-8 md:px-10"
      data-testid="home-today"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="home-today" className="font-serif text-[28px] font-bold text-[var(--foreground)]">
            {t("What to do today")}
          </h2>
          <p className="mt-1 text-[14px] text-[var(--muted-foreground)]">
            {t("Due reviews first, then wrong answers, then keep learning.")}
          </p>
        </div>
        {summary ? (
          <div className="flex gap-2.5">
            <div className="min-w-[96px] rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5">
              <div className="font-serif text-[22px] font-bold leading-tight">{due}</div>
              <div className="text-[12px] text-[var(--muted-foreground)]">{t("Needs Review")}</div>
            </div>
            <div className="min-w-[96px] rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5">
              <div className="font-serif text-[22px] font-bold leading-tight">{wrong}</div>
              <div className="text-[12px] text-[var(--muted-foreground)]">{t("Mistakes")}</div>
            </div>
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-5 py-6 text-center text-[14px] text-[var(--muted-foreground)]">
          {t("Nothing to do right now.")}
        </p>
      ) : (
        <ul className="mt-6 grid gap-2.5 md:grid-cols-2">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                href={row.href}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 transition-shadow hover:shadow-[0_8px_24px_rgba(60,50,30,0.07)]"
              >
                <TutorFace kind={row.face} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium text-[var(--foreground)]">{row.title}</span>
                  <span className={`block truncate text-[12.5px] ${toneText[row.tone]}`}>{row.detail}</span>
                </span>
                <ChevronRight size={16} className="text-[var(--muted-foreground)]" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
