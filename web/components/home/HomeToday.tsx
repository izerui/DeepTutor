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

function TodayStat({ value, label }: { value: number; label: string }) {
  const [initial] = useState(value);
  const [count, setCount] = useState(value);
  useEffect(() => {
    if (!initial || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      const progress = Math.min(1, Math.max(0, (now - start) / 700));
      setCount(Math.round(initial * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [initial]);
  return (
    <div className="dt-stat min-w-[96px] rounded-lg border border-border bg-card px-4 py-2.5">
      <div className="font-serif text-[24px] font-bold leading-tight tabular-nums">{initial === value ? count : value}</div>
      <div className="text-[12px] text-muted-foreground">{label}</div>
    </div>
  );
}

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
  const [selection, setSelection] = useState<string | null>(null);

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

  const current = rows.find(row => row.key === selection) ?? rows[0];
  return (
    <section
      aria-labelledby="home-today"
      className="-mx-6 bg-secondary px-6 py-8 md:-mx-9 md:px-9 md:py-12"
      data-testid="home-today"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="home-today" className="font-serif text-[28px] font-bold text-foreground md:text-[36px]">
            {/* The prototype counts the day's items and marks the count. */}
            {rows.length > 0 ? (
              <>
                {t("Today's")}{" "}
                <span className="dt-mark">{t("{{count}} things to do", { count: rows.length })}</span>
              </>
            ) : (
              t("What to do today")
            )}
          </h2>
          <p className="mt-1 text-[14px] text-[var(--muted-foreground)]">
            {t("Due reviews first, then wrong answers, then keep learning.")}
          </p>
        </div>
        {summary ? (
          <div className="flex gap-2.5">
            <TodayStat value={due} label={t("Needs Review")} />
            <TodayStat value={wrong} label={t("Mistakes")} />
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-5 py-6 text-center text-[14px] text-[var(--muted-foreground)]">
          {t("Nothing to do right now.")}
        </p>
      ) : (
        <div className="dt-today mt-6 grid overflow-hidden rounded-lg border border-[var(--border-soft)] bg-card shadow-[var(--shadow-card)]">
        <ul className="space-y-1 bg-[var(--inset)] p-3 md:border-r md:border-border md:p-5">
          {rows.map((row) => (
            <li key={row.key}>
              <button
                type="button"
                aria-pressed={current === row}
                onClick={() => setSelection(row.key)}
                className={`flex w-full items-center gap-3 rounded-sm border border-transparent p-2.5 text-left transition-colors ${current === row ? "dt-content-selected" : "hover:bg-muted"}`}
              >
                <TutorFace kind={row.face} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-[var(--foreground)]">{row.title}</span>
                  <span className={`block truncate text-[12.5px] ${toneText[row.tone]}`}>{row.detail}</span>
                </span>
                <ChevronRight size={16} className="text-[var(--muted-foreground)]" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div key={current.key} className={`min-w-0 self-center p-6 md:px-12 ${selection ? "dt-change" : ""}`}>
          <TutorFace kind={current.face} size={52} />
          <h3 className="mt-4 break-words font-serif text-[22px] font-bold">{current.title}</h3>
          <p className={`mt-2 text-[14px] ${toneText[current.tone]}`}>{current.detail}</p>
          <Link href={current.href} className="dt-action mt-5 inline-flex min-h-10 items-center gap-2 rounded-sm bg-primary px-4 text-[14px] font-medium text-primary-foreground">
            {t("Continue learning")}<ChevronRight size={16} aria-hidden />
          </Link>
        </div>
        </div>
      )}
    </section>
  );
}
