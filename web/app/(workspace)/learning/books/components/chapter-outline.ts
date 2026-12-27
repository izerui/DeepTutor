import type { TFunction } from "i18next";

import type { Page, QuizAttempt } from "@/lib/book-types";

import type { ChapterSection } from "./BookContents";
import { shortLabel, TYPE_LABEL_EN } from "./PageOutlineNav";

/**
 * The parts of a chapter worth a row of their own under it in the chapter
 * list: every visible block that is not plain running text, plus any text
 * block the author gave a title. Untitled paragraphs would only number the
 * prose ("3.1 Text, 3.2 Text…") without helping anyone find anything.
 */
export function chapterSections(page: Page | null, t: TFunction): ChapterSection[] {
  if (!page) return [];
  return (page.blocks ?? [])
    .filter((block) => block.status !== "hidden")
    .filter((block) => block.type !== "text" || Boolean(block.title?.trim()))
    .filter((block) => block.type !== "user_note")
    .map((block) => ({
      id: block.id,
      label: shortLabel(block, t(TYPE_LABEL_EN[block.type] || block.type)),
    }));
}

/** Quiz questions in this chapter, and how many of them have an answer. */
export function chapterQuizCount(
  page: Page | null,
  attempts: QuizAttempt[] = [],
): { done: number; total: number } {
  if (!page) return { done: 0, total: 0 };
  let total = 0;
  const asked = new Set<string>();
  for (const block of page.blocks ?? []) {
    if (block.type !== "quiz" || block.status === "hidden") continue;
    const questions = (block.payload?.questions as Array<{ question_id?: string }> | undefined) ?? [];
    questions.forEach((question, index) => {
      total += 1;
      asked.add(question.question_id || `${block.id}:${index + 1}`);
    });
  }
  const answered = new Set(
    (Array.isArray(attempts) ? attempts : [])
      .filter((attempt) => attempt.page_id === page.id && asked.has(attempt.question_id))
      .map((attempt) => attempt.question_id),
  );
  return { done: answered.size, total };
}
