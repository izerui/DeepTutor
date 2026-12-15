"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  MessageSquare,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import type { Block, QuizAttempt } from "@/lib/book-types";
import {
  isChoiceQuizQuestion,
  normalizeQuizQuestionType,
  resolveChoiceAnswerKey,
} from "@/lib/quiz-question-type";

export interface QuizAttemptArgs {
  questionId?: string;
  userAnswer?: string;
  /** `undefined` when the reader revealed a written answer without self-grading. */
  isCorrect?: boolean;
}

interface QuizQuestion {
  question_id?: string;
  question?: string;
  question_type?: string;
  options?: Record<string, string> | null;
  correct_answer?: string;
  explanation?: string;
  difficulty?: string;
}

export interface QuizBlockProps {
  block: Block;
  onAttempt?: (block: Block, args: QuizAttemptArgs) => void;
  /** Previous attempts, so answering survives a page switch or a refresh. */
  attempts?: QuizAttempt[];
  onRequestSupplement?: () => void;
  supplementing?: boolean;
  /** Prototype book-read.html "问导师": take this question to the page's tutor. */
  onAskTutor?: (question: string) => void;
}

export default function QuizBlock({
  block,
  onAttempt,
  attempts,
  onRequestSupplement,
  supplementing = false,
  onAskTutor,
}: QuizBlockProps) {
  const { t } = useTranslation();
  const questions =
    (block.payload?.questions as QuizQuestion[] | undefined) || [];

  // Latest attempt per question — what the reader last did here.
  const lastAttempts = useMemo(() => {
    const byQuestion = new Map<string, QuizAttempt>();
    for (const attempt of attempts ?? []) {
      if (attempt.block_id !== block.id) continue;
      byQuestion.set(attempt.question_id, attempt);
    }
    return byQuestion;
  }, [attempts, block.id]);

  const [gotSomethingWrong, setGotSomethingWrong] = useState(false);
  const hasRecordedMiss = useMemo(
    () => [...lastAttempts.values()].some((a) => a.is_correct === false),
    [lastAttempts],
  );
  const offerSupplement =
    !!onRequestSupplement && (gotSomethingWrong || hasRecordedMiss);

  if (questions.length === 0) {
    return (
      <div className="text-[14px] text-[var(--muted-foreground)]">
        {t("No quiz questions generated.")}
      </div>
    );
  }

  return (
    <section>
      <div className="mb-3 flex items-center gap-2 font-sans text-[13px] font-semibold text-[var(--muted-foreground)]">
        <span className="h-px flex-1 bg-[var(--border)]" />
        {t("Quick Check")}
        <span className="h-px flex-1 bg-[var(--border)]" />
      </div>
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <QuizQuestionCard
            key={q.question_id || `${block.id}:${idx + 1}`}
            index={idx}
            question={q}
            questionId={q.question_id || `${block.id}:${idx + 1}`}
            previous={lastAttempts.get(
              q.question_id || `${block.id}:${idx + 1}`,
            )}
            onAttempt={(args) => {
              if (args.isCorrect === false) setGotSomethingWrong(true);
              onAttempt?.(block, args);
            }}
            onAskTutor={onAskTutor}
          />
        ))}
      </div>

      {offerSupplement && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--border)] bg-[var(--background)] px-3 py-2">
          <span className="text-[13px] text-[var(--muted-foreground)]">
            {t("Missed one? I can add a worked explanation and an easier set.")}
          </span>
          <button
            type="button"
            onClick={onRequestSupplement}
            disabled={supplementing}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {supplementing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {supplementing ? t("Adding…") : t("Add extra practice")}
          </button>
        </div>
      )}
    </section>
  );
}

function QuizQuestionCard({
  index,
  question,
  questionId,
  previous,
  onAttempt,
  onAskTutor,
}: {
  onAskTutor?: (question: string) => void;
  index: number;
  question: QuizQuestion;
  questionId: string;
  previous?: QuizAttempt;
  onAttempt?: (args: QuizAttemptArgs) => void;
}) {
  const { t } = useTranslation();
  const normalizedType = normalizeQuizQuestionType(question.question_type);
  const options = question.options || {};
  const isChoice = isChoiceQuizQuestion(normalizedType);
  const correct = String(question.correct_answer || "").trim();
  const correctChoiceKey = resolveChoiceAnswerKey(correct, options);

  // Restore what the reader last did, so leaving and coming back doesn't wipe
  // their answers — the attempts were always persisted, just never read back.
  const [selected, setSelected] = useState<string | null>(
    previous && isChoice ? previous.user_answer || null : null,
  );
  const [revealed, setRevealed] = useState(!!previous);
  const [selfGraded, setSelfGraded] = useState<boolean | null>(
    previous && !isChoice ? previous.is_correct : null,
  );

  const reportedRef = useRef<string | null>(
    previous
      ? `${question.question_id || index}:${previous.user_answer || ""}`
      : null,
  );

  // Choice questions grade themselves the moment the answer is revealed.
  useEffect(() => {
    if (!isChoice || !revealed || !selected || !onAttempt) return;
    const reportKey = `${questionId}:${selected}`;
    if (reportedRef.current === reportKey) return;
    reportedRef.current = reportKey;
    onAttempt({
      questionId,
      userAnswer: selected,
      isCorrect: selected.toUpperCase() === correctChoiceKey,
    });
  }, [
    isChoice,
    revealed,
    selected,
    onAttempt,
    questionId,
    correctChoiceKey,
    index,
  ]);

  const recordSelfGrade = (isCorrect: boolean) => {
    setSelfGraded(isCorrect);
    onAttempt?.({
      questionId,
      userAnswer: isCorrect ? "self:correct" : "self:incorrect",
      isCorrect,
    });
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-4 font-sans">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span className="pt-0.5 text-[15px] font-semibold text-[var(--foreground)]">
            {index + 1}.
          </span>
          <div className="min-w-0 flex-1">
            <MarkdownRenderer
              content={String(question.question || t("(missing)"))}
              variant="compact"
              className="font-sans text-[15px] font-semibold leading-relaxed text-[var(--foreground)] [&_ol]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-1.5 [&_pre]:my-2 [&_ul]:my-2"
              enableMath
            />
          </div>
        </div>
        {question.difficulty && (
          <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
            {/* Stored lowercase ("easy"); the catalog words are capitalised. */}
            {t(question.difficulty.charAt(0).toUpperCase() + question.difficulty.slice(1))}
          </span>
        )}
      </div>

      {isChoice && Object.keys(options).length > 0 ? (
        // Prototype book-read.html: two choices to a row on a wide page.
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {Object.entries(options).map(([key, label]) => {
            const upperKey = key.toUpperCase();
            const isSelected = selected === upperKey;
            const isCorrect = revealed && upperKey === correctChoiceKey;
            const isWrongPick =
              revealed && isSelected && upperKey !== correctChoiceKey;
            return (
              <button
                key={key}
                onClick={() => setSelected(upperKey)}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-[14px] transition-colors ${
                  isCorrect
                    ? "border-[color-mix(in_srgb,var(--success)_45%,transparent)] bg-[var(--success-surface)] text-[var(--success-foreground)]"
                    : isWrongPick
                      ? "border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_7%,var(--card))] text-[var(--destructive)]"
                      : isSelected
                        ? "border-[var(--foreground)] bg-[var(--background)] text-[var(--foreground)]"
                        : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--background)]"
                }`}
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,currentColor_30%,transparent)] text-[12px] font-semibold uppercase opacity-80">
                  {upperKey}
                </span>
                <div className="min-w-0 flex-1 break-words">
                  <MarkdownRenderer
                    content={label}
                    variant="compact"
                    className="font-sans text-[14px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
                    enableMath
                  />
                </div>
                {isCorrect && <CheckCircle2 className="mt-0.5 h-4 w-4" />}
                {isWrongPick && <XCircle className="mt-0.5 h-4 w-4" />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-2 text-[13px] text-[var(--muted-foreground)]">
          {normalizedType === "written"
            ? t("Think about your answer, then reveal the solution.")
            : t("Open response — click reveal to see the model answer.")}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
        {/* Prototype book-read.html: a choice is checked once picked ("检查答案");
            open questions still reveal the model answer. */}
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          disabled={isChoice && !revealed && !selected}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          {revealed ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          {revealed ? t("Hide answer") : isChoice ? t("Check answer") : t("Reveal answer")}
        </button>
        {onAskTutor && (
          <button
            type="button"
            onClick={() => onAskTutor(question.question || "")}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden />
            {t("Ask the tutor")}
          </button>
        )}
        </div>
        {revealed && correct && isChoice && (
          <span className="text-[13px] text-[var(--muted-foreground)]">
            {t("Answer")}:{" "}
            <span className="font-mono text-[var(--foreground)]">
              {correctChoiceKey || correct}
            </span>
          </span>
        )}
      </div>

      {revealed && correct && !isChoice && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5">
          <div className="mb-1 text-[12.5px] font-semibold text-[var(--muted-foreground)]">
            {t("Answer")}
          </div>
          <MarkdownRenderer
            content={correct}
            variant="compact"
            className="font-sans text-[14px] text-[var(--foreground)] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-1.5 [&_pre]:my-2"
            enableMath
          />
        </div>
      )}

      {/* Written answers can only be graded by the reader. Without this they
          were invisible to progress entirely — practice chapters scored zero. */}
      {revealed && !isChoice && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[var(--background)] px-3 py-2">
          <span className="text-[13px] text-[var(--muted-foreground)]">
            {t("How did you do?")}
          </span>
          <div className="flex items-center gap-1.5">
            <SelfGradeButton
              active={selfGraded === true}
              tone="correct"
              label={t("Got it right")}
              onClick={() => recordSelfGrade(true)}
            />
            <SelfGradeButton
              active={selfGraded === false}
              tone="incorrect"
              label={t("Missed it")}
              onClick={() => recordSelfGrade(false)}
            />
          </div>
        </div>
      )}

      {revealed && question.explanation && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5">
          <MarkdownRenderer
            content={String(question.explanation)}
            variant="compact"
            enableMath
          />
        </div>
      )}
    </div>
  );
}

function SelfGradeButton({
  active,
  tone,
  label,
  onClick,
}: {
  active: boolean;
  tone: "correct" | "incorrect";
  label: string;
  onClick: () => void;
}) {
  const activeClass =
    tone === "correct"
      ? "border-[color-mix(in_srgb,var(--success)_45%,transparent)] bg-[var(--success-surface)] text-[var(--success-foreground)]"
      : "border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_7%,var(--card))] text-[var(--destructive)]";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors ${
        active
          ? activeClass
          : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      }`}
    >
      {tone === "correct" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <XCircle className="h-3 w-3" />
      )}
      {label}
    </button>
  );
}
