"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { getPracticeAnalytics, type PracticeAnalytics, type PracticeSummary } from "@/lib/practice-api";
import { getStudyTime, localDay, type StudyDay, type StudyTime, type StudyWay } from "@/lib/study-time";
import { Panel, Readout } from "@/shared/ui/Panel";
import { StackChart, type StackRow } from "@/shared/ui/StackChart";

export type DeskRange = 1 | 7 | 30;
const RANGES: readonly { days: DeskRange; label: string }[] = [
  { days: 1, label: "Today" },
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
];

/** Ways of learning, folded into the four the chart can tell apart. */
const GROUPS: readonly { key: string; label: string; ways: readonly StudyWay[]; color: string }[] = [
  { key: "path", label: "Paths and courses", ways: ["path", "course"], color: "var(--chart-orange)" },
  { key: "read", label: "Books and material", ways: ["book", "reading"], color: "var(--chart-coffee)" },
  { key: "practice", label: "Practice", ways: ["practice"], color: "var(--chart-honey)" },
  { key: "ask", label: "Asking and writing", ways: ["chat", "writing"], color: "var(--chart-brick)" },
];

function groupSeconds(day: StudyDay): Record<string, number> {
  return Object.fromEntries(GROUPS.map((group) => [group.key, group.ways.reduce((sum, way) => sum + (day.ways[way] ?? 0), 0)]));
}
/** A stretch under half a minute is still something: it shows as one minute. */
const minutes = (seconds: number) => (seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0);

export interface DeskNumbers {
  study: StudyTime | null;
  practice: Partial<Record<7 | 30, PracticeAnalytics>>;
  loading: boolean;
}

export function useDeskNumbers(range: DeskRange): DeskNumbers {
  const window = range === 30 ? 30 : 7;
  const [study, setStudy] = useState<StudyTime | null>(null);
  const [practice, setPractice] = useState<DeskNumbers["practice"]>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    getStudyTime(30).then((next) => alive && setStudy(next)).catch(() => undefined).finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  const missing = !practice[window];
  useEffect(() => {
    if (!missing) return;
    let alive = true;
    getPracticeAnalytics("", window, "*").then((next) => alive && setPractice((previous) => ({ ...previous, [window]: next }))).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [missing, window]);
  return { study, practice, loading };
}

export function DeskRangePicker({ value, onChange }: { value: DeskRange; onChange: (range: DeskRange) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("Time range") as string} className="dt-segment inline-flex gap-0.5 rounded-sm bg-muted p-[3px]">
      {RANGES.map((range) => (
        <button key={range.days} type="button" aria-pressed={value === range.days} onClick={() => onChange(range.days)}
          className={`min-h-[30px] whitespace-nowrap px-2.5 text-[13px] font-medium transition-colors ${value === range.days ? "text-foreground" : "text-[var(--muted-foreground)]"}`}>
          {t(range.label)}
        </button>
      ))}
    </div>
  );
}

/** Where the learner stands in the chosen range. A dash means the number could not be read. */
export function DeskReadout({ range, numbers, practice, loading }: { range: DeskRange; numbers: DeskNumbers; practice: PracticeSummary | null; loading: boolean }) {
  const { t } = useTranslation();
  const days = numbers.study?.days.slice(-range) ?? null;
  const sum = days?.reduce((total, day) => total + day.seconds, 0) ?? 0;
  const perGroup = GROUPS.map((group) => ({ group, seconds: days?.reduce((total, day) => total + groupSeconds(day)[group.key], 0) ?? 0 }));
  const top = [...perGroup].sort((a, b) => b.seconds - a.seconds)[0];
  const analytics = numbers.practice[range === 30 ? 30 : 7];
  const reviews = analytics?.totals.reviews ?? 0;
  const long = sum >= 3600 && range > 1;
  const unit = t("questions unit") as string;
  const window = range === 30 ? 30 : 7;
  return (
    <Readout
      loading={loading || numbers.loading}
      cells={[
        {
          key: "time",
          label: range === 1 ? t("Studied today") : t("Studied in {{count}} days", { count: range }),
          value: days ? (long ? (sum / 3600).toFixed(1) : minutes(sum)) : "—",
          unit: days ? t(long ? "hours unit" : "minutes unit") : null,
          detail: range === 1 ? t("Counted while you are on a study page") : t("{{count}} minutes a day on average", { count: minutes(sum / range) }),
        },
        { key: "due", label: t("Due today"), value: practice?.due ?? "—", unit: practice ? unit : null, detail: practice?.overdue ? t("{{count}} overdue", { count: practice.overdue }) : t("Reviewed today: {{count}}", { count: practice?.reviewed_today ?? 0 }) },
        { key: "streak", label: t("Days in a row"), value: numbers.study?.streak ?? "—", unit: numbers.study ? t("days unit") : null, detail: t("Longest: {{count}} days", { count: numbers.study?.longest_streak ?? 0 }) },
        { key: "most", text: true, label: t("Most time on"), value: sum ? t(top.group.label) : "—", detail: sum ? t("{{percent}}% of the time", { percent: Math.round((top.seconds / sum) * 100) }) : t("No study time in this range yet") },
        { key: "mastered", label: t("Mastered knowledge points"), value: analytics?.mastered_points ?? "—", unit: analytics?.mastered_points != null ? t("items unit") : null, detail: t("{{count}} mistakes put right in {{days}} days", { count: analytics?.resolved_mistakes ?? 0, days: window }) },
        { key: "right", label: t("Remembered in review"), value: reviews && analytics ? `${Math.round(((analytics.correct_reviews ?? 0) / reviews) * 100)}%` : "—", detail: reviews ? t("{{count}} reviews in {{days}} days", { count: reviews, days: window }) : t("No reviews in {{days}} days", { days: window }) },
      ]}
    />
  );
}

/** Study time, or questions answered, per day. "Today" still shows a week: one column compares with nothing. */
export function DeskStudyChart({ range, numbers }: { range: DeskRange; numbers: DeskNumbers }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [metric, setMetric] = useState<"time" | "questions">("time");
  const window = range === 30 ? 30 : 7;
  const analytics = numbers.practice[window];
  const rows = useMemo<StackRow[]>(() => {
    const locale = i18n.language || undefined;
    const today = localDay();
    const full = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", weekday: "short" });
    const short = new Intl.DateTimeFormat(locale, window === 7 ? { weekday: "short" } : { month: "numeric", day: "numeric" });
    const row = (day: string, values: Record<string, number>): StackRow => {
      const date = new Date(`${day}T12:00:00`);
      return { key: day, full: full.format(date), label: day === today ? (t("Today") as string) : short.format(date), values, now: day === today };
    };
    if (metric === "questions") return (analytics?.daily ?? []).map((day) => row(day.date, { questions: day.questions, reviews: day.reviews }));
    return (numbers.study?.days.slice(-window) ?? []).map((day) =>
      row(day.date, Object.fromEntries(Object.entries(groupSeconds(day)).map(([key, seconds]) => [key, minutes(seconds)]))));
  }, [analytics, i18n.language, metric, numbers.study, t, window]);
  const series = metric === "time"
    ? GROUPS.map((group) => ({ key: group.key, label: t(group.label) as string, color: group.color }))
    : [
        { key: "questions", label: t("New questions") as string, color: "var(--chart-orange)" },
        { key: "reviews", label: t("Reviews") as string, color: "var(--chart-honey)" },
      ];
  const empty = rows.length > 0 && rows.every((row) => Object.values(row.values).every((value) => !value));
  const unit = metric === "time" ? "{{count}} min" : "{{count}} questions";
  return (
    <Panel
      headingId="desk-study-time"
      data-testid="desk-study-time"
      title={t(metric === "time" ? "Study time" : "Questions answered")}
      note={t("Last {{count}} days", { count: window })}
      action={
        <div role="group" aria-label={t("What to show") as string} className="dt-segment inline-flex gap-0.5 rounded-sm bg-muted p-[3px]">
          {(["time", "questions"] as const).map((key) => (
            <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}
              className={`min-h-[30px] whitespace-nowrap px-2.5 text-[13px] font-medium ${metric === key ? "text-foreground" : "text-[var(--muted-foreground)]"}`}>
              {t(key === "time" ? "Time" : "Question count")}
            </button>
          ))}
        </div>
      }
    >
      {rows.length === 0 ? (
        numbers.loading ? <span className="dt-sk block h-[210px] w-full" /> : <p className="py-10 text-center text-[14px] text-[var(--muted-foreground)]">{t("This could not be loaded. Refresh the page to try again.")}</p>
      ) : (
        <>
          <StackChart key={metric} label={t(metric === "time" ? "Study time" : "Questions answered") as string} series={series} rows={rows}
            format={(value) => t(unit, { count: value }) as string} hint={t("Click to hide or show; Shift-click to keep only this one") as string}
            onPick={(row) => router.push(`/calendar?day=${row.key}`)} pickHint={t("Click to see that day in the calendar") as string} />
          {empty ? (
            <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
              {metric === "time" ? t("Nothing counted yet. Time adds up on its own while you read, practise or talk with the tutor.") : t("No questions answered in these days yet.")}
            </p>
          ) : null}
        </>
      )}
    </Panel>
  );
}
