"use client";

import { useState } from "react";
import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  Bookmark,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type { NotebookCategory, NotebookEntry } from "@/lib/notebook-api";
import { optionIsAnswer, questionResult, questionResultBadge } from "@/lib/question-bank-answers";
import { bookRoute, masterySessionRoute } from "@/lib/learning-routes";
import CategoryMenu from "./CategoryMenu";
import { practiceMarkdown } from "@/lib/practice-content";
import Tooltip from "@/shared/ui/Tooltip";

const SOURCE_LABELS: Record<NotebookEntry["source"], string> = {
  deep_question: "Deep Question",
  mastery_path: "Mastery Path",
  immersive_reading: "Immersive Reading",
  book: "Book",
  partner_chat: "Partner Chat",
  import: "Imported",
  practice_set: "Practice sets",
  remedial: "Remedial practice",
};

const ASSESSMENT_TYPE_LABELS: Record<string, string> = {
  quiz: "Quiz",
  focus_check: "Focus Check",
  qualitative: "Qualitative",
  review: "Review",
};

const QUESTION_TYPE_LABELS: Record<string, string> = {
  choice: "Single Choice",
  short: "Short Answer",
  open: "Short Answer",
  written: "Written Answer",
  concept: "Concept Check",
  fill_in_blank: "Fill in the Blank",
  single_choice: "Single Choice",
  multiple_choice: "Single Choice",
  mcq: "Single Choice",
  multi_choice: "Multiple Select",
  true_false: "True or False",
  fill_blank: "Fill in the Blank",
  short_answer: "Short Answer",
  free_response: "Short Answer",
  essay: "Short Answer",
  coding: "Coding",
};

const TREND_LABELS: Record<NotebookEntry["score_trend"], string> = {
  new: "First Attempt",
  improved: "Improved",
  declined: "Declined",
  unchanged: "Unchanged",
};

interface QuestionCardProps {
  entry: NotebookEntry;
  mistakesOnly?: boolean;
  collapseAnswers?: boolean;
  categories: NotebookCategory[];
  selected: boolean;
  disabled: boolean;
  onToggleSelected: () => void;
  onToggleBookmark: () => void;
  onToggleResolved: () => void;
  onDelete: () => void;
  onFile: (categoryId: number) => Promise<boolean>;
  onUnfile: (categoryId: number) => Promise<boolean>;
  onCreateAndFile: (name: string) => Promise<boolean>;
  /** Practice page only: start a round with just this question (prototype: 练一次). */
  onPractice?: () => void;
}

function AnswerBlock({
  label,
  body,
  tone,
  isCode,
}: {
  label: string;
  body: string;
  tone: "correct" | "wrong" | "neutral";
  isCode: boolean;
}) {
  const toneClass =
    tone === "wrong"
      ? "border-destructive-line/60 bg-destructive-soft/40"
      : tone === "correct"
        ? "border-success-line/60 bg-success-surface/40"
        : "border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]";
  const labelClass =
    tone === "wrong"
      ? "text-destructive"
      : tone === "correct"
        ? "text-success"
        : "text-[var(--muted-foreground)]";

  return (
    <div className={`rounded-sm border px-3 py-2 ${toneClass}`}>
      <div className={`mb-1 text-[12px] font-medium uppercase tracking-wide ${labelClass}`}>
        {label}
      </div>
      <div className="text-[13px] text-[var(--foreground)]">
        {body ? (
          <MarkdownRenderer
            learningTextSize={16}
            content={
              isCode && !body.trimStart().startsWith("```") ? `\`\`\`python\n${body}\n\`\`\`` : body
            }
            variant="prose"
            className="text-[13px] leading-relaxed"
            enableMath
          />
        ) : (
          <span className="text-[var(--muted-foreground)]">—</span>
        )}
      </div>
    </div>
  );
}

/**
 * One bank entry.
 *
 * Reading comes first — question, what was answered, what was right — and
 * the organising controls sit in the header where they are reachable
 * without scrolling past the explanation.
 */
export default function QuestionCard({
  entry,
  mistakesOnly = false,
  collapseAnswers = false,
  categories,
  selected,
  disabled,
  onToggleSelected,
  onToggleBookmark,
  onToggleResolved,
  onDelete,
  onFile,
  onUnfile,
  onCreateAndFile,
  onPractice,
}: QuestionCardProps) {
  const { t } = useTranslation();
  const [answersVisible, setAnswersVisible] = useState(!collapseAnswers);
  const options = entry.options || {};
  const hasOptions = Object.keys(options).length > 0;
  const isCode = entry.question_type === "coding";
  const filed = entry.categories || [];
  const result = questionResult(entry);
  const badge = questionResultBadge(entry);
  const showReviewState =
    !!entry.practice?.is_mistake || mistakesOnly || result === "incorrect" || result === "partial";
  const hasConversationSession =
    !!entry.session_id &&
    !entry.session_id.startsWith("reading-notebook:") &&
    !entry.session_id.startsWith("partner-notebook:");
  const independentProvenance =
    !hasConversationSession &&
    entry.source !== "book" &&
    entry.source !== "immersive_reading" &&
    entry.source !== "mastery_path"
      ? entry.material_title ||
        entry.section_title ||
        (entry.source === "partner_chat" ? entry.session_title : "") ||
        entry.origin_ref ||
        ""
      : "";

  // Prototype practice.html: a collapsed list (the practice page) reads as one
  // row per question — stem, where it came from, its state and actions — with
  // the choices kept beside the answer until opened. The full card stays for
  // the question bank in the learning space.
  const compact = collapseAnswers;
  const wrongCount = Number(entry.practice?.wrong_count ?? 0);
  const facts = [
    entry.knowledge_point_name?.trim() ?? "",
    wrongCount > 0 ? t("Wrong {{count}} times", { count: wrongCount }) : "",
  ].filter(Boolean);
  // Tags, provenance and dates: under the card, or folded in with the answer in a compact row.
  const footerRow = (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {filed.map(category => (
              <span
                key={category.id}
                className="inline-flex items-center gap-1 rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] py-0.5 pl-2 pr-1 text-[var(--muted-foreground)]"
              >
                {category.name}
                <Tooltip label={t("Remove tag")}>
                  <button
                    type="button"
                    onClick={() => void onUnfile(category.id)}
                    disabled={disabled}
                    aria-label={t("Remove tag")}
                    className="rounded-xs p-0.5 transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Tooltip>
              </span>
            ))}
            {hasConversationSession && entry.source !== "import" && (
              <Link
                href={
                  entry.source === "mastery_path" && (entry.mastery_path_id || entry.material_id)
                    ? masterySessionRoute(
                        entry.mastery_path_id || entry.material_id,
                        entry.session_id
                      )
                    : `/chat/${encodeURIComponent(entry.session_id)}`
                }
                className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <ExternalLink size={10} />
                {entry.session_title || t("Original Session")}
              </Link>
            )}
            {independentProvenance && (
              <span className="inline-flex items-center rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)]">
                {independentProvenance}
              </span>
            )}
            {entry.source === "book" && entry.material_id && (
              <Link
                href={bookRoute(entry.material_id, entry.section_id)}
                className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <ExternalLink size={10} />
                {entry.section_title || entry.material_title || t("Material")}
              </Link>
            )}
            {entry.source === "mastery_path" && entry.material_title && (
              <span className="inline-flex items-center rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)]">
                {entry.material_title}
                {entry.section_title ? ` · ${entry.section_title}` : ""}
              </span>
            )}
            {entry.source === "immersive_reading" &&
              (entry.material_title || entry.section_title || entry.material_id) && (
                <span className="inline-flex items-center rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)]">
                  {entry.section_title || entry.material_title || entry.material_id}
                </span>
              )}
            {entry.followup_session_id && (
              <Link
                href={`/chat/${encodeURIComponent(entry.followup_session_id)}`}
                className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] px-2 py-0.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <MessageSquare size={10} />
                {t("Follow-up")}
              </Link>
            )}
          </div>
          {!!entry.practice?.is_mistake && !entry.resolved && (
            <span className="text-[var(--muted-foreground)]">
              {t("Next review: {{date}}", {
                date: new Date(entry.practice.due_at * 1000).toLocaleDateString(),
              })}
            </span>
          )}
          <span className="text-[var(--muted-foreground)]">
            {new Date(entry.created_at * 1000).toLocaleString()}
          </span>
        </div>
  );
  const detailChips = (
    <>
            {entry.difficulty && (
              <span
                className={`rounded-xs px-1.5 py-0.5 text-[12px] font-medium uppercase ${
                  entry.difficulty === "hard"
                    ? "bg-destructive-soft text-destructive"
                    : entry.difficulty === "medium"
                      ? "bg-warning-surface text-warning-foreground"
                      : "bg-success-surface text-success"
                }`}
              >
                {entry.difficulty}
              </span>
            )}
            {entry.question_type && (
              <span className="rounded-xs bg-[var(--muted)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                {t(QUESTION_TYPE_LABELS[entry.question_type] || entry.question_type)}
              </span>
            )}
            {entry.assessment_type && ASSESSMENT_TYPE_LABELS[entry.assessment_type] ? (
              <span className="rounded-xs bg-[var(--muted)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                {t(ASSESSMENT_TYPE_LABELS[entry.assessment_type])}
              </span>
            ) : null}
            {entry.score_trend && (
              <span className="rounded-xs bg-[var(--muted)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                {t(TREND_LABELS[entry.score_trend] || "First Attempt")}
              </span>
            )}
    </>
  );

  const optionList = hasOptions ? (
          <div className="space-y-1">
            {Object.entries(options).map(([key, text]) => {
              const isUserAnswer =
                answersVisible && optionIsAnswer(key, text, entry.user_answer || "");
              const isCorrectAnswer =
                answersVisible && optionIsAnswer(key, text, entry.correct_answer || "");
              const isWrongPick = isUserAnswer && result === "incorrect";
              return (
                <div
                  key={key}
                  className={`flex items-start gap-2.5 rounded-sm border px-3 py-1.5 text-[13px] ${
                    isCorrectAnswer
                      ? "border-success-line bg-success-surface/60"
                      : isWrongPick
                        ? "border-destructive-line bg-destructive-soft/60"
                        : "border-transparent bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]"
                  }`}
                >
                  <span
                    className={`mt-px shrink-0 font-semibold ${
                      isCorrectAnswer
                        ? "text-success"
                        : isWrongPick
                          ? "text-destructive"
                          : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    {key}.
                  </span>
                  <div
                    className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${
                      isCorrectAnswer || isWrongPick
                        ? "text-[var(--foreground)]"
                        : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    <MarkdownRenderer
                      learningTextSize={16}
                      content={practiceMarkdown(text)}
                      variant="compact"
                      className="font-sans text-[13px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
                      allowHtml={false}
                    />
                  </div>
                  {isCorrectAnswer && (
                    <span className="mt-px shrink-0 text-[12px] font-medium text-success">
                      ✓ {t("Correct")}
                    </span>
                  )}
                  {isWrongPick && (
                    <span className="mt-px shrink-0 text-[12px] font-medium text-destructive">
                      ✗ {t("Your pick")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : null;
  const stem = (
    <div
      className={compact ? "min-w-0 text-[14px] font-medium text-foreground [&_*]:!font-sans" : "mt-3 min-w-0 text-[14px] text-foreground sm:pl-[1.625rem]"}
      data-testid="question-stem"
    >
      <MarkdownRenderer
        learningTextSize={16}
        content={practiceMarkdown(entry.question)}
        variant="prose"
        className={`text-[14px] leading-relaxed [overflow-wrap:anywhere] [&_pre]:max-w-full [&_pre]:overflow-x-auto ${compact ? "line-clamp-2 [&_p]:my-0" : ""}`}
        allowHtml={false}
      />
    </div>
  );

  return (
    <li
      className={`group ${compact ? "px-4 py-3" : "rounded-lg border bg-[var(--card)] px-4 py-3.5"} transition-all ${
        selected
          ? compact
            ? "bg-[var(--selected)]"
            : "border-[color-mix(in_srgb,var(--primary)_50%,transparent)] shadow-sm ring-1 ring-[color-mix(in_srgb,var(--primary)_20%,transparent)]"
          : compact
            ? "hover:bg-[color-mix(in_srgb,var(--muted)_40%,transparent)]"
            : "border-[var(--border)] hover:border-[var(--border)] hover:shadow-sm"
      } ${disabled ? "pointer-events-none opacity-50" : ""}`}
    >
      <div className="flex items-start gap-3" data-testid="question-row">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelected}
          aria-label={t("Select")}
          className={`mt-1 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[var(--primary)] transition-opacity ${
            selected ? "opacity-100" : "opacity-70 hover:opacity-100"
          }`}
        />

        <div className="min-w-0 flex-1">
          {compact && stem}
          <div className={compact ? "mt-1.5 flex flex-wrap items-center gap-1.5" : "mb-1.5 flex flex-wrap items-center gap-1.5"}>
            <span
              className={`rounded-xs px-1.5 py-0.5 text-[12px] font-semibold ${badge.className}`}
            >
              {t(badge.label)}
            </span>
            {!compact && detailChips}
            <span className="rounded-xs bg-[var(--muted)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
              {t(SOURCE_LABELS[entry.source] || "Unknown Source")}
            </span>
            {showReviewState && (
              <span
                className={`rounded-xs px-1.5 py-0.5 text-[12px] font-semibold ${
                  entry.resolved
                    ? "bg-success-surface text-success-foreground"
                    : "bg-warning-surface text-warning-foreground"
                }`}
              >
                {entry.resolved ? t("Resolved") : t("Needs Review")}
              </span>
            )}
            {facts.length > 0 && (
              // Prototype practice.html: 来源 · 知识点 · 错 N 次 — the source is the tag before.
              <span data-testid="question-facts" className="text-[12px] text-[var(--muted-foreground)]">
                {facts.join(" · ")}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onPractice && (
            <button
              type="button"
              onClick={onPractice}
              disabled={disabled}
              className="mr-1 rounded-sm border border-[var(--border)] px-2.5 py-1 text-[12px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] disabled:opacity-40"
            >
              {t("Practice once")}
            </button>
          )}
          <CategoryMenu
            categories={categories}
            activeIds={filed.map(category => category.id)}
            disabled={disabled}
            onPick={onFile}
            onUnpick={onUnfile}
            onCreate={onCreateAndFile}
          />
          <Tooltip label={entry.bookmarked ? t("Remove Bookmark") : t("Bookmark")}>
            <button
              type="button"
              onClick={onToggleBookmark}
              disabled={disabled}
              aria-label={entry.bookmarked ? t("Remove Bookmark") : t("Bookmark")}
              className={`rounded-sm p-1.5 transition-colors disabled:opacity-40 ${
                entry.bookmarked
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] hover:text-[var(--foreground)]"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={entry.bookmarked ? "currentColor" : "none"} />
            </button>
          </Tooltip>
          {showReviewState && (
            <Tooltip label={entry.resolved ? t("Reopen Review") : t("Mark Resolved")}>
              <button
                type="button"
                onClick={onToggleResolved}
                disabled={disabled}
                aria-label={entry.resolved ? t("Reopen Review") : t("Mark Resolved")}
                className={`rounded-sm p-1.5 transition-colors disabled:opacity-40 ${
                  entry.resolved
                    ? "text-success"
                    : "text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] hover:text-[var(--foreground)]"
                }`}
              >
                {entry.resolved ? (
                  <RotateCcw className="h-3.5 w-3.5" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}
              </button>
            </Tooltip>
          )}
          <Tooltip label={t("Delete")}>
            <button
              type="button"
              onClick={onDelete}
              disabled={disabled}
              aria-label={t("Delete")}
              className="rounded-sm p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-destructive-soft hover:text-destructive disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {!compact && stem}

      {/* Aligned with the question text: checkbox (0.875rem) + gap (0.75rem). */}
      <div className="mt-3 space-y-2" style={{ paddingLeft: "1.625rem" }}>
        {!compact && optionList}
        <details
          open={collapseAnswers ? undefined : true}
          onToggle={event => setAnswersVisible(event.currentTarget.open)}
          className="space-y-2"
        >
          <summary className="cursor-pointer py-1 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            {t("Answer and explanation")}
          </summary>
          {compact && optionList}
          {compact && <div className="flex flex-wrap items-center gap-1.5">{detailChips}</div>}

          {!hasOptions && (
            <div className="grid gap-2 sm:grid-cols-2">
              <AnswerBlock
                label={`${t("Your Answer")}${
                  result === "correct" ? " ✓" : result === "incorrect" ? " ✗" : ""
                }`}
                body={entry.user_answer}
                tone={
                  result === "correct" ? "correct" : result === "incorrect" ? "wrong" : "neutral"
                }
                isCode={isCode}
              />
              <AnswerBlock
                label={t("Reference Answer")}
                body={entry.correct_answer}
                tone="correct"
                isCode={isCode}
              />
            </div>
          )}

          {entry.explanation && (
            <div className="rounded-sm border border-[var(--inset-border)] bg-[var(--inset)] px-3 py-2">
              <div className="mb-1 text-[12px] font-medium uppercase tracking-wide text-ink-tag">
                {t("Explanation")}
              </div>
              <div className="text-[13px] leading-relaxed text-[var(--foreground)]">
                <MarkdownRenderer
                  learningTextSize={16}
                  content={entry.explanation}
                  variant="prose"
                  className="text-[13px] leading-relaxed"
                  enableMath
                />
              </div>
            </div>
          )}

          {!!entry.practice?.review_count && (
            <AnswerBlock
              label={t("Latest practice answer")}
              body={entry.practice.last_answer || ""}
              tone={entry.practice.last_rating === "again" ? "wrong" : "neutral"}
              isCode={isCode}
            />
          )}
          {compact && footerRow}
        </details>
        {!compact && footerRow}
      </div>
    </li>
  );
}
