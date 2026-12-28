"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { MessageItem } from "@/features/chat/ChatStateAdapter";
import {
  extractQuizQuestions,
  extractQuizTurnId,
  extractStreamingQuizQuestions,
} from "@/lib/quiz-types";
import { Dialog } from "@/shared/ui/Dialog";

const QuizViewer = dynamic(() => import("@/components/quiz/QuizViewer"), {
  ssr: false,
});

/**
 * "Quiz me on this page", answered in a dialog over the page.
 *
 * The questions are still written by a quiz turn in the reading
 * conversation — same engine, same saved answers, and the transcript keeps
 * the card for later. The dialog only shows that turn's questions the moment
 * they stream in, so the learner answers them over the page they are about
 * instead of in a 380px column beside it.
 */
export function PageQuizDialog({
  messages,
  since,
  isStreaming,
  sessionId,
  language,
  onClose,
}: {
  messages: MessageItem[];
  /** Transcript length when the quiz was asked for: its turn comes after. */
  since: number;
  isStreaming: boolean;
  sessionId: string | null;
  language?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const turn = useMemo(
    () =>
      messages
        .slice(since)
        .find(
          (message) =>
            message.role === "assistant" &&
            message.capability === "deep_question",
        ) ?? null,
    [messages, since],
  );
  const questions = useMemo(() => {
    if (!turn) return null;
    const result = turn.events?.find((event) => event.type === "result");
    return (
      (result ? extractQuizQuestions(result.metadata) : null) ??
      extractStreamingQuizQuestions(turn.events ?? [])
    );
  }, [turn]);
  const turnId = useMemo(
    () => (turn ? extractQuizTurnId(turn.events) : null),
    [turn],
  );
  // Failed only once its own turn has ended empty: before the turn starts
  // streaming there is simply nothing to show yet.
  const failed = Boolean(turn) && !isStreaming && !questions?.length;

  return (
    <Dialog
      open
      size="lg"
      title={t("Quiz me on this page")}
      description={t(
        "Questions about the page you are on. Your answers are saved like any other quiz.",
      )}
      closeLabel={t("Close")}
      onClose={onClose}
      keeps
    >
      <div className="max-h-[min(66vh,640px)] overflow-y-auto pr-1">
        {questions?.length ? (
          <QuizViewer
            questions={questions}
            sessionId={sessionId}
            turnId={turnId}
            language={language}
          />
        ) : failed ? (
          <p className="py-6 text-center text-[14px] text-[var(--muted-foreground)]">
            {t("No questions came back this time. Try again in a moment.")}
          </p>
        ) : (
          <p
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-[14px] text-[var(--muted-foreground)]"
          >
            <Loader2 size={16} className="animate-spin" />
            {t("Writing questions about this page…")}
          </p>
        )}
      </div>
    </Dialog>
  );
}
