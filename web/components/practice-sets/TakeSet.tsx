"use client";

import { Flag, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { withdrawnText } from "@/components/catalog/Withdrawn";
import InlineMarkdown from "@/components/common/InlineMarkdown";
import { ChatScene } from "@/components/study/ChatScene";
import { confirmAction } from "@/lib/confirm";
import { forgetPaperDraft, readPaperDraft, writePaperDraft } from "@/lib/paper-draft";
import { submitSet, takeSet, type ResultValue, type SubmitResult, type TakeView } from "@/lib/practice-sets-api";
import { errorText } from "@/lib/server-message";
import { Button } from "@/shared/ui/Button";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { choicesOf, pick, QuestionAnswer } from "./QuestionAnswer";

const RESULT_LABEL: Record<ResultValue, string> = {
  correct: "Correct",
  partial: "Partly correct",
  incorrect: "Incorrect",
  ungraded: "Not graded",
  pending: "Submitted",
};
const RESULT_TONE: Record<ResultValue, string> = {
  correct: "bg-success-surface text-success-foreground",
  partial: "bg-warning-surface text-warning-foreground",
  incorrect: "bg-destructive-soft text-destructive-text",
  ungraded: "bg-[var(--muted)] text-[var(--muted-foreground)]",
  pending: "bg-[var(--muted)] text-[var(--muted-foreground)]",
};

/** The latest attempt of a reopened set, shown as if just submitted. */
function restored(view: TakeView): SubmitResult | null {
  const latest = view.submissions[view.submissions.length - 1];
  if (!latest || latest.revision !== view.latest_revision) return null;
  // The paper has changed since: a new sheet, the old score stays in the title row.
  if (!view.unavailable && latest.revision !== view.current_revision) return null;
  const answers = new Map(view.questions.map((question) => [question.question_id, question] as const));
  // Answers of this version show only when the attempt was on this version.
  const revealed = view.answers_revealed && latest.revision === view.current_revision;
  return {
    submission_id: latest.id,
    revision: latest.revision,
    score: latest.score,
    max_score: latest.max_score,
    answers_revealed: revealed,
    results: view.latest_results.map((row) => {
      const question = answers.get(row.question_id);
      return revealed && question ? { ...row, correct_answer: question.correct_answer, explanation: question.explanation } : row;
    }),
  };
}

const clock = (seconds: number) => {
  const rest = `${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${rest}` : rest;
};

/**
 * A learner answers a practice set (spec §8.3; prototype paper.html): the
 * questions, and the answer card beside them — the time spent, a key for every
 * question, what is left. Every submission is graded and kept.
 */
export function TakeSet({ setId, back }: { setId: string; back?: { label: string; onBack: () => void } }) {
  const { t } = useTranslation();
  const [view, setView] = useState<TakeView | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<ReadonlySet<string>>(() => new Set());
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const answering = Boolean(view) && !result && !view?.unavailable;

  useEffect(() => {
    let alive = true;
    takeSet(setId)
      .then((next) => {
        if (!alive) return;
        setView(next);
        setCurrent(next.questions[0]?.question_id ?? "");
        // Reopening shows the last attempt instead of a blank sheet, unless a new one was begun.
        const draft = next.unavailable ? null : readPaperDraft(setId, next.current_revision);
        const last = restored(next);
        if (draft) {
          setAnswers(draft.answers);
          setFlags(new Set(draft.flags));
          setSeconds(draft.seconds);
        } else if (last) {
          setResult(last);
          setAnswers(Object.fromEntries(last.results.map((row) => [row.question_id, row.answer ?? ""])));
        }
      })
      .catch((reason) => alive && setError(errorText(reason, t)));
    return () => {
      alive = false;
    };
  }, [setId, t]);

  useEffect(() => {
    if (!answering || paused || busy) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [answering, busy, paused]);
  const revision = view?.current_revision ?? 0;
  const begun = seconds > 0 && (flags.size > 0 || Object.values(answers).some((answer) => answer.trim()));
  useEffect(() => {
    if (answering && begun) writePaperDraft(setId, revision, { answers, flags: [...flags], seconds });
  }, [answering, answers, begun, flags, revision, seconds, setId]);

  const questions = useMemo(() => view?.questions ?? [], [view]);
  const answer = useCallback((id: string, value: string) => setAnswers((now) => ({ ...now, [id]: value })), []);
  const flag = useCallback((id: string) => setFlags((now) => {
    const next = new Set(now);
    if (!next.delete(id)) next.add(id);
    return next;
  }), []);
  const goTo = useCallback((id: string) => {
    setCurrent(id);
    const row = [...(list.current?.children ?? [])].find((item) => (item as HTMLElement).dataset.question === id) as HTMLElement | undefined;
    const scroller = list.current?.closest<HTMLElement>("[data-paper-scroll]");
    if (row && scroller) scroller.scrollTo({ top: row.offsetTop - 16, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, []);

  // Number keys choose, F marks, arrows move — unless one is typing.
  useEffect(() => {
    if (!answering || busy) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const typing = target?.closest("textarea, select, [contenteditable='true'], [role=dialog]") || (target instanceof HTMLInputElement && !["radio", "checkbox"].includes(target.type));
      if (typing) return;
      const at = questions.findIndex((question) => question.question_id === current);
      const question = questions[at];
      if (!question) return;
      const choice = choicesOf(question)[Number(event.key) - 1];
      if (choice) answer(question.question_id, pick(question, answers[question.question_id] ?? "", choice));
      else if (event.key.toLowerCase() === "f") flag(question.question_id);
      else if (event.key === "ArrowDown" && questions[at + 1]) goTo(questions[at + 1].question_id);
      else if (event.key === "ArrowUp" && questions[at - 1]) goTo(questions[at - 1].question_id);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, answering, answers, busy, current, flag, goTo, questions]);

  if (error && !view) return <p role="alert" className="p-5 text-[13px] text-destructive">{error}</p>;
  if (!view) return <div aria-busy="true" className="space-y-4 p-5"><span className="dt-sk block h-8 w-64" /><span className="dt-sk block h-40 w-full rounded-lg" /></div>;

  const isAnswered = (id: string) => Boolean((answers[id] ?? "").trim());
  const answered = questions.filter((question) => isAnswered(question.question_id)).length;
  const unanswered = questions.length - answered;
  const flagged = questions.filter((question) => flags.has(question.question_id)).length;
  const byQuestion = new Map((result?.results ?? []).map((row) => [row.question_id, row]));
  const last = view.submissions[view.submissions.length - 1];

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      // The time worked, counted back from now: pauses are not part of it.
      setResult(await submitSet(setId, answers, Date.now() / 1000 - seconds, view.current_revision));
      forgetPaperDraft(setId, view.current_revision);
      list.current?.closest<HTMLElement>("[data-paper-scroll]")?.scrollTo?.({ top: 0 });
    } catch (reason) {
      setError(errorText(reason, t));
    } finally {
      setBusy(false);
    }
  };
  const hand = async () => {
    if (unanswered || flagged) {
      const yes = await confirmAction({
        title: unanswered ? t("{{count}} questions are unanswered. Submit anyway?", { count: unanswered }) : t("Submit now?"),
        body: flagged ? t("{{count}} are still marked to come back to.", { count: flagged }) : undefined,
        confirmLabel: t("Submit"),
        danger: false,
      });
      if (!yes) return;
    }
    await submit();
  };
  const again = () => {
    setResult(null);
    setAnswers({});
    setFlags(new Set());
    setSeconds(0);
    setPaused(false);
    goTo(questions[0]?.question_id ?? "");
  };
  const stateOf = (id: string) => {
    const graded = byQuestion.get(id);
    if (graded) return graded.result === "correct" ? "right" : graded.result === "incorrect" || graded.result === "partial" ? "wrong" : "answered";
    return isAnswered(id) ? "answered" : "open";
  };

  return (
    <ChatScene
      title={view.title}
      meta={
        <>
          {back ? <><button type="button" className="hover:text-[var(--foreground)] hover:underline" onClick={back.onBack}>{back.label}</button>{" · "}</> : null}
          {[
            view.teacher,
            t("{{count}} questions", { count: questions.length }),
            view.attempts_left != null ? t("{{count}} attempts left", { count: view.attempts_left }) : t("Unlimited attempts"),
            !result && last?.score != null ? t("Last time {{score}} / {{max}}", { score: last.score, max: last.max_score }) : "",
          ].filter(Boolean).join(" · ")}
        </>
      }
      keepSide
      sideLabel={t("Answer card")}
      sideToggle={`${t("Answer card")} ${answered} / ${questions.length}`}
      side={
        <>
          <DetailHead title={t("Answer card")} meta={result ? t("Press a number to go to that question") : t("Press a number to go there; look at the marked ones again before submitting")} />
          {view.unavailable || result ? null : (
            <DetailSection title={t("Time spent")} note={t("No limit; it is only counted")}>
              <div className="flex items-center gap-3">
                <b role="timer" aria-label={t("Time spent")} className="text-[28px] font-semibold leading-none tabular-nums tracking-[-0.02em]">{clock(seconds)}</b>
                <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? t("Go on") : t("Pause")} className="dt-action inline-flex size-9 items-center justify-center rounded-sm border border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]">
                  {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                </button>
                {paused ? <span className="text-[13px] text-[var(--muted-foreground)]">{t("Paused")}</span> : null}
              </div>
              <span aria-hidden="true" className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[var(--muted)]"><span className="block h-full rounded-full bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${questions.length ? (answered / questions.length) * 100 : 0}%` }} /></span>
            </DetailSection>
          )}
          <DetailSection title={t("Questions")} note={result ? undefined : t("Answered {{done}} / {{total}}", { done: answered, total: questions.length })}>
            <div className="dt-sheet-keys">
              {questions.map((question, index) => (
                <button key={question.question_id} type="button" onClick={() => goTo(question.question_id)} className="dt-sheet-key"
                  data-state={stateOf(question.question_id)} data-flag={(!result && flags.has(question.question_id)) || undefined}
                  aria-current={question.question_id === current ? "true" : undefined}
                  aria-label={[t("Question {{n}}", { n: index + 1 }), result ? t(RESULT_LABEL[byQuestion.get(question.question_id)?.result ?? "pending"]) : isAnswered(question.question_id) ? t("Answered") : t("Not answered yet"), !result && flags.has(question.question_id) ? t("Marked to come back to") : ""].filter(Boolean).join(", ")}>
                  {index + 1}
                </button>
              ))}
            </div>
            {result ? null : (
              <p className="mt-3 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
                {t("A dot at the corner: marked to come back to.")}
                <span className="max-side:hidden"> {t("Keys: 1–9 choose, F marks, ↑ ↓ move.")}</span>
              </p>
            )}
          </DetailSection>
          <div className="dt-detail-foot">
            {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
            {view.unavailable ? null : result ? (
              <Button onClick={again}>{t("Answer again")}</Button>
            ) : (
              <Button loading={busy} onClick={() => void hand()}>{busy ? t("Grading…") : t("Submit")}</Button>
            )}
          </div>
        </>
      }
    >
      <div data-paper-scroll className="relative h-full overflow-y-auto px-4 py-4 md:px-5">
        <div className="mx-auto flex max-w-[860px] flex-col gap-4 pb-10">
          {view.description && <p className="whitespace-pre-line text-[14px] text-[var(--muted-foreground)]">{view.description}</p>}
          {view.unavailable ? (
            // Polish batch §1: one's own last attempt, read-only; nothing more to answer.
            <p role="status" className="rounded-sm bg-[var(--muted)] px-4 py-3 text-[14px] text-[var(--muted-foreground)]" data-testid="take-unavailable">
              {withdrawnText(view.unavailable, t)}
            </p>
          ) : result ? null : (
            <p className="rounded-sm border border-[var(--filter-set)] bg-[var(--accent-soft)] px-4 py-3 text-[14px]">
              {last && last.revision !== view.current_revision ? <b className="block font-medium">{t("The author has changed this paper since your last attempt.")}</b> : null}
              {t("The tutor gives no hints on a paper. After submitting you see every answer marked; the wrong ones go to your mistake book.")}
            </p>
          )}
          {result && (
            <div role="status" className="dt-panel !mt-0 flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-[13px]">
              <p className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">
                {result.score === null ? t("Submitted") : t("Score {{score}} / {{max}}", { score: result.score, max: result.max_score })}
              </p>
              <div className="min-w-0 flex-1 text-[var(--muted-foreground)] max-sm:order-last max-sm:basis-full">
                {result.score !== null && view.class_average != null && <p>{t("Learners' average {{score}} / {{max}}", { score: view.class_average, max: result.max_score })}</p>}
                {result.answers_revealed && <p>{t("Wrong answers were added to your mistakes.")}</p>}
              </div>
              {result.answers_revealed && <Link href="/learning/practice?tab=mistakes" className="dt-link">{t("Open the mistake book")}</Link>}
            </div>
          )}
          <ol ref={list} className="flex flex-col gap-4">
            {questions.map((question, index) => {
              const id = question.question_id;
              const graded = byQuestion.get(id);
              return (
                <li key={id} data-question={id} data-testid="paper-question" className="dt-panel !mt-0 px-5 py-4" onPointerDownCapture={() => setCurrent(id)} onFocusCapture={() => setCurrent(id)}>
                  <div className="mb-3 flex items-center gap-2 text-[13px]">
                    <b className="text-[14px] font-semibold">{t("Question {{n}}", { n: index + 1 })}</b>
                    <span className="text-[var(--muted-foreground)]">{t("{{count}} points", { count: question.points })}</span>
                    {graded ? (
                      <span className={`ml-auto rounded-full px-2 py-0.5 text-[12px] font-medium ${RESULT_TONE[graded.result]}`}>
                        {t(RESULT_LABEL[graded.result])}{graded.points !== null && ` · ${graded.points} / ${graded.max_points}`}
                      </span>
                    ) : answering ? (
                      <button type="button" aria-pressed={flags.has(id)} onClick={() => flag(id)} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-[13px] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] aria-pressed:text-[var(--primary)]">
                        <Flag size={13} aria-hidden="true" fill={flags.has(id) ? "currentColor" : "none"} />
                        {flags.has(id) ? t("Marked") : t("Mark to come back")}
                      </button>
                    ) : null}
                  </div>
                  <p className="mb-3 whitespace-pre-line text-[16px] leading-relaxed"><InlineMarkdown content={question.question} /></p>
                  <QuestionAnswer question={question} value={answers[id] ?? ""} disabled={busy || !answering} correct={graded?.correct_answer} onChange={(value) => answer(id, value)} />
                  {graded && (graded.result === "ungraded" || graded.feedback || graded.correct_answer !== undefined || graded.explanation) ? (
                    <div className="mt-3 space-y-1.5 rounded-sm bg-[var(--surface-subtle)] px-4 py-3 text-[14px] leading-relaxed">
                      {graded.result === "ungraded" && <p className="text-[var(--muted-foreground)]">{t("AI couldn't grade this question yet; it will be graded automatically later.")}</p>}
                      {graded.feedback && <p>{graded.feedback}</p>}
                      {graded.correct_answer !== undefined && <p><span className="font-medium">{t("Answer")}:</span> <InlineMarkdown content={graded.correct_answer} /></p>}
                      {graded.explanation && <p className="whitespace-pre-line text-[var(--muted-foreground)]"><InlineMarkdown content={graded.explanation} /></p>}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
          {/* On a narrow screen the card is a sheet; the way to hand in stays with the last question. */}
          {view.unavailable ? null : (
            <div className="flex justify-end side:hidden">
              {result ? <Button onClick={again}>{t("Answer again")}</Button> : <Button loading={busy} onClick={() => void hand()}>{t("Submit")}</Button>}
            </div>
          )}
        </div>
      </div>
    </ChatScene>
  );
}
