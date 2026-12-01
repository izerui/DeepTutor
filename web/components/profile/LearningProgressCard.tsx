"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { getPracticeAnalytics, type PracticeAnalytics as BaseAnalytics } from "@/lib/practice-api";
import { fetchAccountProgress, type AccountProgressSummary } from "@/lib/profile-api";

/** The practice report plus the server's count of recalled ("good"/"easy") reviews. */
export type PracticeAnalytics = BaseAnalytics & { correct_reviews?: number };

interface Stats {
  analytics: PracticeAnalytics | null;
  paths: AccountProgressSummary[] | null;
}

/** Last-7-days slice of the 30-day practice report, oldest first. */
export function lastWeek(analytics: PracticeAnalytics) {
  return analytics.daily.slice(-7);
}

/** Share of reviews the learner recalled ("good"/"easy"); null with no reviews. */
export function reviewAccuracy(analytics: PracticeAnalytics): number | null {
  const reviews = analytics.totals.reviews;
  if (!reviews || analytics.correct_reviews === undefined) return null;
  return Math.round((analytics.correct_reviews / reviews) * 100);
}

const SHOWN_PATHS = 4;

/** Share of a path's points cleared; older servers only report average accuracy. */
export function pathMasteryPct(row: AccountProgressSummary): number {
  if (row.mastered_kp_count === undefined) return row.avg_mastery_pct;
  return row.kp_count ? Math.round((row.mastered_kp_count / row.kp_count) * 100) : 0;
}

/**
 * Account-wide learning progress on the profile page: practice reviews (the
 * only per-day activity the server records — there is no study-time log yet)
 * and mastery across every learning path in every workspace.
 */
export function LearningProgressCard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const [analytics, paths] = await Promise.allSettled([
      getPracticeAnalytics("", 30, "*"),
      fetchAccountProgress(),
    ]);
    const next: Stats = {
      analytics: analytics.status === "fulfilled" ? analytics.value : null,
      paths: paths.status === "fulfilled" ? paths.value : null,
    };
    if (!next.analytics && !next.paths) setFailed(true);
    setStats(next);
  }, []);

  useEffect(() => {
    // Deferred so the fetch result never sets state synchronously in the effect body.
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const analytics = stats?.analytics ?? null;
  const paths = stats?.paths ?? null;
  const week = analytics ? lastWeek(analytics) : [];
  const weekReviews = week.reduce((sum, day) => sum + day.reviews, 0);
  const accuracy = analytics ? reviewAccuracy(analytics) : null;
  const mastered = paths?.reduce((sum, row) => sum + (row.mastered_kp_count ?? 0), 0) ?? null;
  const peak = Math.max(1, ...week.map((day) => day.reviews));
  const shownPaths = [...(paths ?? [])]
    .sort((a, b) => b.updated_at - a.updated_at)
    .slice(0, SHOWN_PATHS);

  const tiles: { value: string; unit: string; label: string }[] = [
    {
      value: analytics ? String(weekReviews) : "—",
      unit: t("questions"),
      label: t("Reviewed in the last 7 days"),
    },
    {
      value: mastered === null ? "—" : String(mastered),
      unit: t("points"),
      label: t("Knowledge points mastered"),
    },
    {
      value: accuracy === null ? "—" : `${accuracy}%`,
      unit: "",
      label: t("Review accuracy, last 30 days"),
    },
  ];

  return (
    <section
      aria-labelledby="profile-progress-title"
      className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="profile-progress-title" className="text-[16px] font-semibold text-[var(--foreground)]">
          {t("Learning progress")}
        </h2>
        <Link href="/learning" className={pageActionClass("secondary")}>
          {t("Start learning")}
        </Link>
      </div>

      {!stats ? (
        <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">{t("Loading…")}</p>
      ) : failed ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-[var(--secondary)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
          {t("Could not load your learning progress.")}
          <button type="button" onClick={() => void load()} className={pageActionClass("secondary")}>
            {t("Retry")}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2.5">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-3"
              >
                <div className="font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
                  {tile.value}
                  {tile.unit && tile.value !== "—" && (
                    <small className="ml-1 font-sans text-[13px] font-normal text-[var(--muted-foreground)]">
                      {tile.unit}
                    </small>
                  )}
                </div>
                <div className="mt-0.5 text-[12px] leading-snug text-[var(--muted-foreground)]">
                  {tile.label}
                </div>
              </div>
            ))}
          </div>

          <h3 className="mb-2 mt-5 text-[13px] font-medium text-[var(--muted-foreground)]">
            {t("Mastery by learning path")}
          </h3>
          {paths === null ? (
            <p className="text-sm text-[var(--muted-foreground)]">{t("Could not load your learning paths.")}</p>
          ) : shownPaths.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">{t("No learning paths yet.")}</p>
          ) : (
            <ul className="space-y-1">
              {shownPaths.map((row) => {
                const pct = Math.min(100, Math.max(0, pathMasteryPct(row)));
                return (
                <li key={`${row.content_workspace_id ?? ""}:${row.book_id}`} className="flex items-center gap-3 py-1.5">
                  <TutorFace kind={faceForKey(row.book_id)} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-[var(--foreground)]">{row.name}</span>
                      <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">
                        {t("{{done}} of {{total}} mastered", {
                          done: row.mastered_kp_count ?? 0,
                          total: row.kp_count,
                        })}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-[7px] overflow-hidden rounded-full bg-[var(--secondary)]"
                      role="progressbar"
                      aria-label={row.name}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                    >
                      <i
                        className="block h-full rounded-full bg-[var(--success)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="w-10 shrink-0 text-right text-[14px] font-semibold text-[var(--foreground)]">
                    {pct}%
                  </span>
                </li>
                );
              })}
            </ul>
          )}

          <h3 className="mb-1 mt-5 text-[13px] font-medium text-[var(--muted-foreground)]">
            {t("Questions reviewed per day, last 7 days")}
          </h3>
          {analytics === null ? (
            <p className="text-sm text-[var(--muted-foreground)]">{t("Could not load your practice records.")}</p>
          ) : (
            <>
              <div className="flex h-[132px] items-end gap-2 sm:gap-3" role="list" aria-label={t("Questions reviewed per day, last 7 days")}>
                {week.map((day, index) => {
                  const today = index === week.length - 1;
                  const label = today ? t("Today") : day.date.slice(5);
                  return (
                    <div
                      key={day.date}
                      role="listitem"
                      aria-label={`${label}: ${day.reviews}`}
                      className="flex min-w-0 flex-1 flex-col items-center gap-1"
                    >
                      <span className="text-[12px] text-[var(--muted-foreground)]">{day.reviews}</span>
                      <i
                        className={`block w-full max-w-9 rounded-t-md rounded-b-sm ${
                          today ? "bg-[var(--success)]" : "bg-[color-mix(in_srgb,var(--success)_32%,var(--card))]"
                        }`}
                        style={{ height: `${Math.max(3, Math.round((day.reviews / peak) * 84))}px` }}
                      />
                      <span
                        className={`whitespace-nowrap text-[12px] ${
                          today ? "font-medium text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
                {t("Study time is not recorded yet, so this counts reviewed practice questions.")}
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
