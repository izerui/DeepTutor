"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useFeatured } from "@/components/catalog/FeaturedRows";
import { LearnerLessonDetail } from "@/components/tasks/LearnerLessonDetail";
import { useLearningIndex } from "@/hooks/useLearningIndex";
import { recentLearningActivity } from "@/lib/learning-dashboard";
import { getAssignedTask, getHome, listMyTasks, type AssignedTask, type HomeData } from "@/lib/tasks-api";
import { AiUsageNote } from "./AiUsage";
import { FavoriteUpdates, HomeAnnouncements, PopularRow } from "./DeskSections";
import { HomeMarket } from "./HomeMarket";
import { DeskResume, DeskStart, DeskToday, DeskWays } from "./StudyDesk";
import { authorTaskHref, isContentKey } from "./task-links";

/**
 * The study desk (docs/design/spec/navigation-and-layout.md §5 A): one
 * question per region — where did I stop (resume), what is due (today), what
 * else could I start (one box, three intents) — then what is new to explore.
 * Everything a learner already owns or published lives in "My learning"; the
 * desk does not repeat it.
 */
export default function LearnerHome() {
  const { t } = useTranslation();
  const index = useLearningIndex();
  const [home, setHome] = useState<HomeData | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AssignedTask | null>(null);
  const popular = useFeatured()?.popular ?? [];

  const refresh = useCallback(() => {
    getHome()
      .then(setHome)
      .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
  }, [t]);
  useEffect(refresh, [refresh]);

  // ``?task=`` (a notification's link) opens one lesson directly, also when already here.
  const taskParam = useSearchParams().get("task");
  const router = useRouter();
  useEffect(() => {
    const key = taskParam;
    if (!key) return;
    getAssignedTask(key)
      .then(setSelected)
      .catch(async () => {
        // Older notifications named a practice set or a path as a task; open it directly.
        if (isContentKey(key)) return router.replace(authorTaskHref(key, false));
        // A lesson one sent out opens in its editor (traceability #7).
        const own = await listMyTasks().then((rows) => rows.some((row) => row.id === key)).catch(() => false);
        if (own) router.replace(authorTaskHref(key, true));
        else setError(t("This lesson is no longer available."));
      });
  }, [t, taskParam, router]);

  const latest = index.loading ? undefined : recentLearningActivity(index.sources)[0] ?? null;

  return (
    <div className="dt-desk min-w-0 px-6 pb-16 pt-8 md:px-9 lg:pt-10">
      {latest === undefined ? (
        <div aria-busy="true" data-loading-skeleton className="h-[188px] animate-pulse border-b border-[var(--border-soft)]" />
      ) : (
        <DeskResume activity={latest} />
      )}
      <DeskWays />
      {error ? <p role="alert" className="mt-4 text-[12px] text-destructive">{error}</p> : null}
      <AiUsageNote />
      {selected ? (
        <div className="mt-8">
          <LearnerLessonDetail
            key={selected.key}
            task={selected}
            onChanged={(next) => {
              setSelected(next);
              refresh();
            }}
          />
        </div>
      ) : null}

      <div className="dt-desk-grid mt-8">
        <div className="max-lg:order-2"><DeskStart heading={Boolean(latest)} /></div>
        <DeskToday
          sources={index.sources}
          practice={index.practice}
          assigned={home?.assigned ?? []}
          onOpenTask={(task) => {
            setSelected(task);
            window.scrollTo?.({ top: 0 });
          }}
        />
      </div>

      <div className="mt-12 space-y-12">
        {home ? (
          <>
            <HomeAnnouncements items={home.announcements ?? []} />
            <HomeMarket items={home.market ?? []} onJoined={refresh} />
          </>
        ) : (
          <div aria-busy="true" className="h-40 animate-pulse rounded-lg bg-[var(--muted)]" />
        )}
        <FavoriteUpdates />
        <PopularRow popular={popular} />
      </div>
    </div>
  );
}
