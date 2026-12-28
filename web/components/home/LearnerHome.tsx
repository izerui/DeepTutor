"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { PAGE_TITLE_CLASS, PageContainer } from "@/components/layout/FeaturePage";
import { Board, Panel } from "@/shared/ui/Panel";
import { useFeatured } from "@/components/catalog/FeaturedRows";
import { LearnerLessonDetail } from "@/components/tasks/LearnerLessonDetail";
import { useLearningIndex } from "@/hooks/useLearningIndex";
import { recentLearningActivity } from "@/lib/learning-dashboard";
import { getAssignedTask, getHome, listMyTasks, type AssignedTask, type HomeData } from "@/lib/tasks-api";
import { FavoriteUpdates, HomeAnnouncements, PopularRow } from "./DeskSections";
import { HomeMarket } from "./HomeMarket";
import { DeskRangePicker, DeskReadout, DeskStudyChart, useDeskNumbers, type DeskRange } from "./DeskStudyTime";
import { DeskChats, DeskResume, DeskStart, DeskToday, DeskUsage } from "./StudyDesk";
import { authorTaskHref, isContentKey } from "./task-links";
import { PageTitle } from "@/components/layout/PageTitle";
import { useAddressState } from "@/shared/ui/address-state";

/**
 * Today (docs/design/prototype/index.html): a board. The main column answers
 * where do I stand (readout), what is due (today's list) and what else could I
 * start; the rail holds the one thing to pick up again, the AI left today and
 * the last conversations. Everything a learner owns lives in "My learning";
 * this page does not repeat it.
 */
export default function LearnerHome() {
  const { t, i18n } = useTranslation();
  const index = useLearningIndex();
  const [home, setHome] = useState<HomeData | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AssignedTask | null>(null);
  const [address, setAddress] = useAddressState(["range"]);
  const range: DeskRange = address.range === "7" ? 7 : address.range === "30" ? 30 : 1;
  const setRange = (next: DeskRange) => setAddress({ range: next === 1 ? "" : String(next) });
  const numbers = useDeskNumbers(range);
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

  const openTask = useCallback((task: AssignedTask) => {
    setSelected(task);
    window.scrollTo?.({ top: 0 });
  }, []);
  const latest = index.loading ? undefined : recentLearningActivity(index.sources)[0] ?? null;

  const date = new Intl.DateTimeFormat(i18n.language || undefined, { month: "long", day: "numeric", weekday: "long" }).format(new Date());

  return (
    <PageContainer>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-[var(--muted-foreground)]">{date}</p>
          <PageTitle className={PAGE_TITLE_CLASS}>{t("Today")}</PageTitle>
        </div>
        <DeskRangePicker value={range} onChange={setRange} />
      </header>
      {error ? <p role="alert" className="mb-4 text-[13px] text-destructive">{error}</p> : null}
      {selected ? (
        <div className="mb-4">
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

      <Board
        railLabel={t("At a glance") as string}
        rail={
          <>
            {latest === undefined ? <Panel aria-busy="true" title={t("Pick up where you left off")}><span className="dt-sk block h-3 w-1/2" /><span className="dt-sk mt-3 block h-5 w-4/5" /><span className="dt-sk mt-4 block h-10 w-full" /></Panel> : <DeskResume activity={latest} />}
            <DeskUsage />
            <DeskChats />
          </>
        }
      >
        <DeskReadout range={range} numbers={numbers} practice={index.practice} loading={index.loading} />
        <DeskToday
          sources={index.sources}
          practice={index.practice}
          loading={index.loading}
          assigned={home?.assigned ?? []}
          onOpenTask={openTask}
        />
        <DeskStudyChart range={range} numbers={numbers} />
        <DeskStart heading={Boolean(latest)} />
        <HomeAnnouncements items={home?.announcements ?? []} />
        <HomeMarket items={home?.market ?? []} loading={!home} onJoined={refresh} />
        <FavoriteUpdates />
        <PopularRow popular={popular} />
      </Board>
    </PageContainer>
  );
}
