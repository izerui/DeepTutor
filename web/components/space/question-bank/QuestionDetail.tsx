"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Bookmark, CheckCheck, ExternalLink, MessageCircle, RotateCcw, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import { PracticeSession } from "@/components/learning/practice/PracticeSession";
import { QuestionInsight } from "@/components/learning/practice/QuestionInsight";
import { bookRoute, masterySessionRoute } from "@/lib/learning-routes";
import type { NotebookCategory, NotebookEntry } from "@/lib/notebook-api";
import { practiceMarkdown } from "@/lib/practice-content";
import { optionIsAnswer, questionResult, questionResultBadge } from "@/lib/question-bank-answers";
import { openTutor, useTutorFocus } from "@/lib/tutor-focus";
import { Button } from "@/shared/ui/Button";
import { DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";
import Tooltip from "@/shared/ui/Tooltip";
import CategoryMenu from "./CategoryMenu";

export const SOURCE_LABELS: Record<NotebookEntry["source"], string> = {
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

/** The question's text; a row shows two lines of it, the detail all. */
export function QuestionStem({ entry, short = false }: { entry: NotebookEntry; short?: boolean }) {
  return (
    <div data-testid="question-stem" className={short ? "text-[14px] font-medium" : "text-[16px] font-medium text-foreground"}>
      <MarkdownRenderer
        learningTextSize={16}
        content={practiceMarkdown(entry.question)}
        variant="prose"
        className={`leading-relaxed [overflow-wrap:anywhere] [&_p]:my-0 [&_pre]:max-w-full [&_pre]:overflow-x-auto ${short ? "line-clamp-2 text-[14px]" : "text-[16px]"}`}
        allowHtml={false}
      />
    </div>
  );
}

function AnswerBlock({ label, body, tone, isCode }: { label: string; body: string; tone: "correct" | "wrong" | "neutral"; isCode: boolean }) {
  const toneClass = tone === "wrong"
    ? "border-destructive-line/60 bg-destructive-soft/40"
    : tone === "correct" ? "border-success-line/60 bg-success-surface/40" : "border-[var(--border)] bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]";
  const labelClass = tone === "wrong" ? "text-destructive" : tone === "correct" ? "text-success" : "text-[var(--muted-foreground)]";
  return (
    <div className={`rounded-sm border px-3 py-2 ${toneClass}`}>
      <div className={`mb-1 text-[12px] font-medium ${labelClass}`}>{label}</div>
      <div className="text-[13px] text-[var(--foreground)]">
        {body ? (
          <MarkdownRenderer
            learningTextSize={16}
            content={isCode && !body.trimStart().startsWith("```") ? `\`\`\`python\n${body}\n\`\`\`` : body}
            variant="prose"
            className="text-[13px] leading-relaxed"
            enableMath
          />
        ) : <span className="text-[var(--muted-foreground)]">—</span>}
      </div>
    </div>
  );
}

/** The choices with what was picked and what is right, or both answers side by side; then why. */
export function QuestionAnswers({ entry }: { entry: NotebookEntry }) {
  const { t } = useTranslation();
  const options = Object.entries(entry.options || {});
  const isCode = entry.question_type === "coding";
  const result = questionResult(entry);
  return (
    <div className="space-y-2">
      {options.length > 0 ? (
        <div className="space-y-1">
          {options.map(([key, text]) => {
            const isCorrectAnswer = optionIsAnswer(key, text, entry.correct_answer || "");
            const isWrongPick = optionIsAnswer(key, text, entry.user_answer || "") && result === "incorrect";
            const tone = isCorrectAnswer
              ? "border-success-line bg-success-surface/60"
              : isWrongPick ? "border-destructive-line bg-destructive-soft/60" : "border-transparent bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]";
            const ink = isCorrectAnswer ? "text-success" : isWrongPick ? "text-destructive" : "text-[var(--muted-foreground)]";
            return (
              <div key={key} className={`flex items-start gap-2.5 rounded-sm border px-3 py-1.5 text-[13px] ${tone}`}>
                <span className={`mt-px shrink-0 font-semibold ${ink}`}>{key}.</span>
                <div className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${isCorrectAnswer || isWrongPick ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                  <MarkdownRenderer
                    learningTextSize={16}
                    content={practiceMarkdown(text)}
                    variant="compact"
                    className="font-sans text-[13px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
                    allowHtml={false}
                  />
                </div>
                {isCorrectAnswer ? <span className="mt-px shrink-0 text-[12px] font-medium text-success">✓ {t("Correct")}</span> : null}
                {isWrongPick ? <span className="mt-px shrink-0 text-[12px] font-medium text-destructive">✗ {t("Your pick")}</span> : null}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <AnswerBlock label={`${t("Your Answer")}${result === "correct" ? " ✓" : result === "incorrect" ? " ✗" : ""}`} body={entry.user_answer}
            tone={result === "correct" ? "correct" : result === "incorrect" ? "wrong" : "neutral"} isCode={isCode} />
          <AnswerBlock label={t("Reference Answer")} body={entry.correct_answer} tone="correct" isCode={isCode} />
        </>
      )}
      {entry.explanation ? (
        <div className="rounded-sm border border-[var(--inset-border)] bg-[var(--inset)] px-3 py-2">
          <div className="mb-1 text-[12px] font-medium text-ink-tag">{t("Explanation")}</div>
          <div className="text-[13px] leading-relaxed text-[var(--foreground)]">
            <MarkdownRenderer learningTextSize={16} content={entry.explanation} variant="prose" className="text-[13px] leading-relaxed" enableMath />
          </div>
        </div>
      ) : null}
      {entry.practice?.review_count ? (
        <AnswerBlock label={t("Latest practice answer")} body={entry.practice.last_answer || ""} tone={entry.practice.last_rating === "again" ? "wrong" : "neutral"} isCode={isCode} />
      ) : null}
    </div>
  );
}

/** Where the question was met: a link back when that place still exists, else its name. */
export function QuestionOrigin({ entry }: { entry: NotebookEntry }) {
  const { t } = useTranslation();
  const session = entry.session_id || "";
  const conversation = Boolean(session) && !session.startsWith("reading-notebook:") && !session.startsWith("partner-notebook:") && entry.source !== "import";
  const links: { href: string; label: string }[] = [];
  let name = "";
  if (conversation) {
    links.push({
      href: entry.source === "mastery_path" && (entry.mastery_path_id || entry.material_id)
        ? masterySessionRoute(entry.mastery_path_id || entry.material_id, session)
        : `/chat/${encodeURIComponent(session)}`,
      label: entry.session_title || (t("Original Session") as string),
    });
  }
  if (entry.source === "book" && entry.material_id) {
    links.push({ href: bookRoute(entry.material_id, entry.section_id), label: entry.section_title || entry.material_title || (t("Material") as string) });
  } else if (entry.source === "mastery_path") {
    name = [entry.material_title, entry.section_title].filter(Boolean).join(" · ");
  } else if (entry.source === "immersive_reading") {
    name = entry.section_title || entry.material_title || entry.material_id;
  } else if (!conversation) {
    name = entry.material_title || entry.section_title || (entry.source === "partner_chat" ? entry.session_title : "") || entry.origin_ref || "";
  }
  if (entry.followup_session_id) links.push({ href: `/chat/${encodeURIComponent(entry.followup_session_id)}`, label: t("Follow-up") as string });
  return (
    <span className="flex flex-col items-start gap-0.5">
      {name ? <span>{name}</span> : null}
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="dt-link inline-flex items-center gap-1 [overflow-wrap:anywhere]">
          {link.label}<ExternalLink size={12} aria-hidden="true" className="shrink-0" />
        </Link>
      ))}
      {!name && !links.length ? "—" : null}
    </span>
  );
}

const plain = (text: string) => text.replace(/[#*_`>$\\]/g, "").replace(/\s+/g, " ").trim();

/**
 * One question beside the list (docs/design/prototype/mistakes.html, right):
 * do it again right here, its rhythm and history, the answer when one wants
 * it, where it came from, and what else can be done with it.
 */
export default function QuestionDetail({
  entry,
  workspaceId,
  categories,
  disabled,
  onToggleBookmark,
  onToggleResolved,
  onDelete,
  onFile,
  onUnfile,
  onCreateAndFile,
  onPractised,
}: {
  entry: NotebookEntry;
  workspaceId?: string;
  categories: NotebookCategory[];
  disabled: boolean;
  onToggleBookmark: () => void;
  onToggleResolved: () => void;
  onDelete: () => void;
  onFile: (categoryId: number) => Promise<boolean>;
  onUnfile: (categoryId: number) => Promise<boolean>;
  onCreateAndFile: (name: string) => Promise<boolean>;
  /** A round with this question ended. */
  onPractised: () => void;
}) {
  const { t } = useTranslation();
  const [answering, setAnswering] = useState(false);
  const filed = entry.categories || [];
  const result = questionResult(entry);
  const badge = questionResultBadge(entry);
  const mistake = Boolean(entry.practice?.is_mistake) || result === "incorrect" || result === "partial";
  const wrong = Number(entry.practice?.wrong_count ?? 0);
  const title = plain(entry.question).slice(0, 80);
  useTutorFocus(title, `${entry.question}\n${t("My answer: {{answer}}", { answer: entry.user_answer || "—" })}`);
  const tag = "rounded-tag px-2 py-0.5 text-[12px] font-medium";
  const facts: [string, ReactNode][] = [
    [t("From"), <QuestionOrigin key="from" entry={entry} />],
    [t("Source"), t(SOURCE_LABELS[entry.source] || "Unknown Source")],
    ...(entry.question_type ? [[t("Question type"), t(QUESTION_TYPE_LABELS[entry.question_type] || entry.question_type)] as [string, ReactNode]] : []),
    ...(entry.assessment_type && ASSESSMENT_TYPE_LABELS[entry.assessment_type] ? [[t("Kind"), t(ASSESSMENT_TYPE_LABELS[entry.assessment_type])] as [string, ReactNode]] : []),
    ...(entry.score_trend ? [[t("Score Trend"), t(TREND_LABELS[entry.score_trend] || "First Attempt")] as [string, ReactNode]] : []),
    [t("Saved on"), new Date(entry.created_at * 1000).toLocaleDateString()],
  ];
  return (
    <div data-testid="question-detail">
      <header className="dt-detail-head">
        <p className="mb-2 flex flex-wrap items-center gap-1.5 pr-8">
          {entry.knowledge_point_name?.trim() ? <span className={`${tag} bg-[var(--muted)]`}>{entry.knowledge_point_name}</span> : null}
          <span className={`${tag} ${badge.className}`}>{t(badge.label)}</span>
          {mistake ? (
            <span className={`${tag} ${entry.resolved ? "bg-success-surface text-success-foreground" : "bg-warning-surface text-warning-foreground"}`}>
              {entry.resolved ? t("Resolved") : t("Needs Review")}
            </span>
          ) : null}
        </p>
        <QuestionStem entry={entry} />
        {wrong > 0 ? <p className="mt-1.5 text-[12px] text-[var(--muted-foreground)]">{t("Wrong {{count}} times", { count: wrong })}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {!answering ? <Button variant="primary" disabled={disabled} onClick={() => setAnswering(true)}>{t("Do it once now")}</Button> : null}
          <Button variant="secondary" onClick={() => openTutor()}><MessageCircle size={15} aria-hidden="true" />{t("Ask about it")}</Button>
          <MoreMenu label={t("More actions")} items={[
            { key: "bookmark", label: entry.bookmarked ? t("Remove Bookmark") : t("Bookmark"), icon: <Bookmark size={14} aria-hidden="true" fill={entry.bookmarked ? "currentColor" : "none"} />, onSelect: onToggleBookmark, disabled },
            mistake && { key: "resolved", label: entry.resolved ? t("Reopen Review") : t("Mark Resolved"), icon: entry.resolved ? <RotateCcw size={14} aria-hidden="true" /> : <CheckCheck size={14} aria-hidden="true" />, onSelect: onToggleResolved, disabled },
            { key: "delete", label: t("Delete"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: onDelete, disabled },
          ]} />
        </div>
      </header>
      {answering ? (
        <section aria-label={t("Do it once now") as string} className="border-b border-[var(--border-soft)] px-5 py-4">
          <PracticeSession bare ids={[entry.id]} backLabel={t("Back to the list") as string} onClose={() => { setAnswering(false); onPractised(); }} />
        </section>
      ) : (
        <QuestionInsight inDetail id={entry.id} workspaceId={workspaceId} revision={entry.updated_at} />
      )}
      {!answering ? (
        <section className="border-b border-[var(--border-soft)] px-5 py-3">
          <details>
            <summary className="cursor-pointer py-1 text-[13px] font-semibold">{t("Answer and explanation")}</summary>
            <div className="mt-2"><QuestionAnswers entry={entry} /></div>
          </details>
        </section>
      ) : null}
      <DetailSection title={t("Tags")}>
        <div className="flex flex-wrap items-center gap-1.5">
          {filed.map((category) => (
            <span key={category.id} className={`${tag} inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--card)] !pr-1`}>
              {category.name}
              <Tooltip label={t("Remove tag")}>
                <button type="button" onClick={() => void onUnfile(category.id)} disabled={disabled} aria-label={`${t("Remove tag")}: ${category.name}`}
                  className="grid h-5 w-5 place-items-center rounded-xs text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40">
                  <X size={11} aria-hidden="true" />
                </button>
              </Tooltip>
            </span>
          ))}
          <CategoryMenu categories={categories} activeIds={filed.map((category) => category.id)} disabled={disabled} label={t("Add tag") as string} variant="outlined" align="left"
            onPick={onFile} onUnpick={onUnfile} onCreate={onCreateAndFile} />
        </div>
      </DetailSection>
      <DetailSection title={t("Details")}>
        <dl className="space-y-1.5 text-[13px]">
          {facts.map(([name, value]) => (
            <div key={name} className="grid grid-cols-[84px_minmax(0,1fr)] gap-3"><dt className="text-[var(--muted-foreground)]">{name}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </DetailSection>
    </div>
  );
}
