"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import type { CourseOutlinePath, CourseState } from "@/lib/courses-api";
import {
  fetchObjectiveSteps,
  startMasteryObjective,
  type ObjectiveStep,
  type ObjectiveSteps,
} from "@/lib/learning-api";
import { practiceRoute } from "@/lib/learning-routes";
import { masterySessionRoute } from "@/lib/mastery-mode";
import { listNotebookEntries, type NotebookEntry } from "@/lib/notebook-api";
import { getPracticeQueue, type PracticeQuestion } from "@/lib/practice-api";

const plain = (text: string) => text.replace(/[#*_`>$\\]/g, "").replace(/\s+/g, " ").trim();

const STEP_TONE: Record<ObjectiveStep["status"], string> = {
  done: "bg-[var(--success-surface)] text-[var(--success)]",
  warn: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]",
  active: "bg-[var(--foreground)] text-[var(--background)]",
  waiting: "border border-[var(--inset-border)] bg-[var(--card)] text-[var(--muted-foreground)]",
};

function useCurrentPath(state: CourseState | null): CourseOutlinePath | null {
  const paths = state?.outline ?? [];
  return paths.find((path) => path.current) ?? paths[0] ?? null;
}

/** 学习: the level being studied now and its steps (例题 / 讲解 / 检查点 / 检测题). */
export function SubjectStudy({ state, courseId }: { state: CourseState | null; courseId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const path = useCurrentPath(state);
  const current = path?.current ?? null;
  const [steps, setSteps] = useState<ObjectiveSteps | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!path || !current) return;
    let active = true;
    fetchObjectiveSteps(path.path_id, current.kp_id)
      .then((result) => active && setSteps(result))
      .catch((err) => active && setError(err instanceof Error ? err.message : String(err)));
    return () => {
      active = false;
    };
  }, [path, current]);

  if (!path)
    return <p className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-[13px] text-[var(--muted-foreground)]">{t("This subject has no Mastery Path yet")}</p>;
  if (!current)
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-center">
        <p className="font-serif text-[18px] font-semibold">{t("Every level is mastered")}</p>
        <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">{t("Passed levels come back on their review dates.")}</p>
      </div>
    );
  const continueStudy = () => {
    const open = () => router.push(masterySessionRoute(path.path_id, "study", courseId));
    void startMasteryObjective(path.path_id, current.kp_id).then(open, open);
  };
  const stepLabel = (step: ObjectiveStep) => {
    switch (step.kind) {
      case "example":
        return t("Example {{n}}", { n: step.index ?? 1 });
      case "explanation":
        return t("Explanation");
      case "checkpoint":
        return t("Checkpoint");
      default:
        return t("Check");
    }
  };
  const stepDetail = (step: ObjectiveStep) => {
    if (step.kind === "explanation") return step.parts ? t("{{count}} parts explained", { count: step.parts }) : step.detail;
    if (step.kind === "check")
      return step.needed
        ? t("{{streak}} right in a row; {{needed}} needed to pass", { streak: step.correct_streak ?? 0, needed: step.needed })
        : step.detail || t("Explain it in your own words to pass");
    return step.detail;
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-serif text-[20px] font-bold">
            {t("Level {{n}} · {{name}}", { n: current.ordinal, name: current.name })}
          </p>
          <span className="rounded-full bg-[var(--warning-surface)] px-2 py-0.5 text-[12px] text-[var(--warning-foreground)]">{t("Learning")}</span>
          {steps ? (
            <span className="text-[12px] text-[var(--muted-foreground)]">
              {steps.teaching_strategy === "probe_first" ? t("Check first, then explain") : t("Explain first, then check")}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">{current.module_name}</p>
        {error ? <p role="alert" className="mt-3 text-[13px] text-[var(--destructive)]">{error}</p> : null}
        {!steps && !error ? <div aria-busy="true" className="mt-4 h-40 animate-pulse rounded-xl bg-[var(--inset)]" /> : null}
        {steps ? (
          steps.steps.length ? (
            <ol className="mt-4 space-y-2">
              {steps.steps.map((step, index) => (
                <li key={`${step.kind}-${index}`} className="flex items-start gap-3 rounded-xl bg-[var(--inset)] px-3.5 py-3">
                  <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] ${STEP_TONE[step.status]}`}>
                    {step.status === "done" ? "✓" : step.status === "warn" ? "!" : index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium">
                      {stepLabel(step)}
                      {step.title && step.kind !== "check" ? <span className="font-normal text-[var(--muted-foreground)]"> · {plain(step.title)}</span> : null}
                    </p>
                    {stepDetail(step) ? <p className="text-[12px] text-[var(--muted-foreground)]">{plain(stepDetail(step) ?? "")}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">{t("Nothing studied on this level yet. Start and the steps appear here.")}</p>
          )
        ) : null}
        {steps?.pending ? (
          <p className="mt-3 text-[12px] text-[var(--muted-foreground)]">{t("A question is waiting for your answer in the session.")}</p>
        ) : null}
        <button type="button" onClick={continueStudy} className="mt-4 rounded-full bg-[var(--primary)] px-5 py-2.5 text-[13px] font-medium text-[var(--primary-foreground)]">
          {t("Continue studying")}
        </button>
      </div>
    </div>
  );
}

/** 复习: what is due now — passed levels on the Mastery Path and saved questions in this subject. */
export function SubjectReview({ state, courseId }: { state: CourseState | null; courseId: string }) {
  const { t } = useTranslation();
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  useEffect(() => {
    let active = true;
    getPracticeQueue(courseId)
      .then((rows) => active && setQuestions(rows))
      .catch(() => active && setQuestions([]));
    return () => {
      active = false;
    };
  }, [courseId]);
  const paths = (state?.outline ?? []).filter((path) => path.due.length);
  const empty = !paths.length && questions !== null && !questions.length;
  return (
    <div className="space-y-4">
      <p className="text-[12px] text-[var(--muted-foreground)]">{t("Comes back on a forgetting curve: answer it right and the next review moves further out.")}</p>
      {paths.map((path) => (
        <section key={path.path_id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[14px] font-semibold">{t("Levels due on {{name}}", { name: path.name })}</p>
            <Link href={masterySessionRoute(path.path_id, "review", courseId)} className="rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[13px] text-[var(--primary-foreground)]">
              {t("Review {{count}} levels", { count: path.due.length })}
            </Link>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {path.due.map((kp) => (
              <li key={kp.kp_id} className="flex justify-between py-2 text-[13px]">
                {kp.name}
                <span className="text-[var(--warning-foreground)]">{t("Due today")}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {questions === null ? <div aria-busy="true" className="h-24 animate-pulse rounded-2xl bg-[var(--inset)]" /> : null}
      {questions && questions.length > 0 ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[14px] font-semibold">{t("Questions due in this subject")}</p>
            <Link href={practiceRoute(new URLSearchParams({ course: courseId }))} className="rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[13px] text-[var(--primary-foreground)]">
              {t("Review {{count}} questions", { count: questions.length })}
            </Link>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {questions.slice(0, 8).map((row) => (
              <li key={row.entry.id} className="truncate py-2 text-[13px]">
                {plain(row.entry.question)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {empty ? <p className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-[13px] text-[var(--muted-foreground)]">{t("Nothing is due for review in this subject.")}</p> : null}
    </div>
  );
}

/** 错题: this subject's open mistakes; they are worked on in Practice. */
export function SubjectMistakes({ courseId }: { courseId: string }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<NotebookEntry[] | null>(null);
  useEffect(() => {
    let active = true;
    listNotebookEntries({ course_id: courseId, is_correct: false, resolved: false, limit: 50 })
      .then((result) => active && setRows(result.items))
      .catch(() => active && setRows([]));
    return () => {
      active = false;
    };
  }, [courseId]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-[var(--muted-foreground)]">{t("A mistake is closed when a review answers it right.")}</p>
        <Link
          href={practiceRoute(new URLSearchParams({ course: courseId, tab: "mistakes" }))}
          className="shrink-0 rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[13px] text-[var(--primary-foreground)]"
        >
          {t("Work on them in Practice")}
        </Link>
      </div>
      {rows === null ? <div aria-busy="true" className="h-24 animate-pulse rounded-2xl bg-[var(--inset)]" /> : null}
      {rows && !rows.length ? (
        <p className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-[13px] text-[var(--muted-foreground)]">{t("No open mistakes in this subject yet.")}</p>
      ) : null}
      {rows?.map((entry) => (
        <div key={entry.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <p className="text-[14px] font-medium">{plain(entry.question)}</p>
          {entry.ai_judgment ? (
            <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">{t("AI Judgment")}: {plain(entry.ai_judgment)}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entry.categories?.map((tag) => (
              <span key={tag.id} className="rounded-full bg-[var(--inset)] px-2 py-0.5 text-[12px]">
                {tag.name}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
