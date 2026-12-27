"use client";

import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import InlineMarkdown from "@/components/common/InlineMarkdown";
import type { PracticeQuestion } from "@/lib/practice-sets-api";

/** The keys marked right, however an old set stored them ("A, C", "True"). */
function keysOf(answer: string | undefined): Set<string> {
  return new Set((answer ?? "").split(",").map((key) => key.trim()).filter(Boolean));
}

/** The choices one can pick by number: A, B… or true and false. */
export function choicesOf(question: PracticeQuestion): string[] {
  if (question.question_type === "choice" || question.question_type === "multi_choice") return Object.keys(question.options);
  return question.question_type === "concept" ? ["True", "False"] : [];
}

/** The answer after one choice is picked (or, where several count, picked or let go). */
export function pick(question: PracticeQuestion, value: string, key: string): string {
  if (question.question_type !== "multi_choice") return key;
  const next = keysOf(value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return [...next].sort().join(",");
}

/** One answer control per question type (choice keys are stored like "A" or "A,C"). */
export function QuestionAnswer({
  question,
  value,
  onChange,
  disabled,
  correct,
}: {
  question: PracticeQuestion;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Shown once answers are revealed: marks the right choices, and a wrong pick. */
  correct?: string;
}) {
  const { t } = useTranslation();
  const name = `answer-${question.question_id}`;
  const choices = choicesOf(question);
  if (choices.length) {
    const chosen = keysOf(value);
    const right = correct === undefined ? null : keysOf(correct);
    const concept = question.question_type === "concept";
    return (
      <div className="dt-choices" data-few={concept || Object.values(question.options).every((text) => text.length <= 24) || undefined}>
        {choices.map((key) => {
          const on = chosen.has(key);
          const mark = right?.has(key) ? "right" : right && on ? "wrong" : undefined;
          return (
            <label key={key} className="dt-choice" data-on={on || undefined} data-mark={mark}>
              <input
                type={question.question_type === "multi_choice" ? "checkbox" : "radio"}
                name={name}
                disabled={disabled}
                checked={on}
                onChange={() => onChange(pick(question, value, key))}
              />
              {concept ? (
                <span>{key === "True" ? t("True") : t("False")}</span>
              ) : (
                <>
                  <b>{key}.</b>
                  <span className="min-w-0 flex-1"><InlineMarkdown content={question.options[key]} /></span>
                </>
              )}
              {mark === "right" ? <Check size={15} aria-label={t("Correct answer")} className="shrink-0 text-success-foreground" /> : mark === "wrong" ? <X size={15} aria-label={t("Your pick")} className="shrink-0 text-destructive" /> : null}
            </label>
          );
        })}
      </div>
    );
  }
  const field = "w-full rounded-sm border border-[var(--border)] bg-[var(--card)] text-[14px] shadow-[var(--shadow-control)] outline-none focus:border-[var(--brand)] focus:ring-[3px] focus:ring-[var(--ring-soft)] disabled:shadow-none";
  return question.question_type === "fill_in_blank" ? (
    <input
      aria-label={t("Your answer")}
      placeholder={t("Write the answer")}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${field} h-10 max-w-[420px] px-3`}
    />
  ) : (
    <textarea
      aria-label={t("Your answer")}
      placeholder={t("Write the answer")}
      disabled={disabled}
      value={value}
      rows={question.question_type === "coding" ? 8 : 4}
      onChange={(e) => onChange(e.target.value)}
      className={`${field} p-3 leading-relaxed ${question.question_type === "coding" ? "font-mono" : ""}`}
    />
  );
}
