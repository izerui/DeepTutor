"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, type MutableRefObject } from "react";
import { Loader2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TutorFace } from "@/components/common/TutorFace";
import { MasteryComposer } from "@/components/space/learning/MasteryComposer";
import { useChatStateAdapter } from "@/features/chat/ChatStateAdapter";
import { COURSE_STUDY_CAPABILITY } from "@/hooks/useCourseStudySession";
import { copyText } from "@/lib/clipboard";

const ChatMessageList = dynamic(
  () => import("@/features/chat/messages").then((module) => module.ChatMessageList),
  { ssr: false },
);

/**
 * The subject page's middle column: the course assistant (course_study
 * capability) for this subject, on the shared chat runtime the page drives
 * through useCourseStudySession. Its tools edit the syllabus and materials;
 * the page refreshes the right column when a turn settles.
 */
export default function CourseAssistantPanel({
  courseName,
  ready,
  onNewConversation,
  prefillInputRef,
  openingPrompt = "",
  onOpeningSent,
}: {
  /** Sent once as the first message of an empty conversation (new subject: agree the outline). */
  openingPrompt?: string;
  onOpeningSent?: () => void;
  courseName: string;
  ready: boolean;
  onNewConversation: () => void;
  prefillInputRef: MutableRefObject<((text: string) => void) | null>;
}) {
  const { t } = useTranslation();
  const {
    state,
    submitUserReply,
    regenerateLastMessage,
    resendLastMessage,
    deleteTurn,
    discardFailedSubmission,
    retryFailedSubmission,
    editMessage,
    switchBranch,
    sendMessage,
  } = useChatStateAdapter();
  const openedRef = useRef(false);
  useEffect(() => {
    if (!openingPrompt || openedRef.current || !ready) return;
    if (state.isStreaming || state.messages.length > 0) return;
    // The composer pins the course assistant; wait until the session carries it.
    if (state.activeCapability !== COURSE_STUDY_CAPABILITY) return;
    openedRef.current = true;
    void sendMessage(openingPrompt);
    onOpeningSent?.();
  }, [openingPrompt, onOpeningSent, ready, sendMessage, state.activeCapability, state.isStreaming, state.messages.length]);
  const copyAssistantMessage = useCallback((content: string) => copyText(content), []);
  const hasMessages = state.messages.length > 0;

  return (
    <section
      aria-label={t("Course assistant") as string}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--secondary)]"
    >
      <header className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
        <TutorFace kind="tutor" size={30} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-semibold text-[var(--foreground)]">{t("Course assistant")}</h2>
          <p className="truncate text-[12px] text-[var(--muted-foreground)]">
            {t("Plan and adjust this subject together; the panel on the right follows.")}
          </p>
        </div>
        <button
          type="button"
          onClick={onNewConversation}
          disabled={!ready || state.isStreaming}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-[12.5px] text-[var(--foreground)] transition-colors hover:bg-[var(--background)] disabled:opacity-50"
        >
          <Plus size={13} strokeWidth={2} aria-hidden="true" />
          {t("New chat")}
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {!ready ? (
          <div className="flex h-full items-center justify-center text-[var(--muted-foreground)]">
            <Loader2 className="h-5 w-5 animate-spin" aria-label={t("Loading") as string} />
          </div>
        ) : hasMessages ? (
          <ChatMessageList
            messages={state.messages}
            isStreaming={state.isStreaming}
            sessionId={state.sessionId}
            language={state.language}
            onCopyAssistantMessage={copyAssistantMessage}
            onRegenerateMessage={regenerateLastMessage}
            canResendLastTurn={state.lastTurnFailed}
            onResendLastTurn={resendLastMessage}
            onDeleteTurn={deleteTurn}
            onDiscardFailedSubmission={discardFailedSubmission}
            onRetryFailedSubmission={retryFailedSubmission}
            selectedBranches={state.selectedBranches}
            onEditMessage={editMessage}
            onSwitchBranch={switchBranch}
            onSubmitUserReply={submitUserReply}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <TutorFace kind="tutor" size={44} />
            <p className="mt-3 font-serif text-[18px] font-bold text-[var(--foreground)]">
              {t("Plan “{{name}}” with the course assistant", { name: courseName })}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
              {t("Ask it to draft the syllabus, attach material, or say what to study next.")}
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-[var(--border)] bg-[var(--secondary)] p-3">
        <MasteryComposer
          placeholder={t("Tell the course assistant what to change…") as string}
          disabled={!ready}
          prefillInputRef={prefillInputRef}
          pinnedCapability={COURSE_STUDY_CAPABILITY}
        />
      </div>
    </section>
  );
}
