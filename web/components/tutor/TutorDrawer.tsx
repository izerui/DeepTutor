"use client";

import { BackToLatest } from "@/components/chat/BackToLatest";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { Eye, Loader2, Maximize2, Plus, Send, Square, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TutorMark } from "@/components/common/Marks";
import { GeogebraTabProvider } from "@/context/GeogebraTabContext";
import { QuizFollowupProvider } from "@/context/QuizFollowupContext";
import { ChatMessageList } from "@/features/chat/messages";
import { ChatStateAdapterProvider, useChatStateAdapter } from "@/features/chat/ChatStateAdapter";
import { COMMAND_CONFIRMATION_FAILED } from "@/features/chat/transport/command-delivery";
import { useChatAutoScroll } from "@/hooks/useChatAutoScroll";
import { useWorkspaceChatActions } from "@/hooks/useWorkspaceChatActions";
import { hasPendingAskUser, REPLY_SENT_AS_NEW_MESSAGE } from "@/lib/ask-user-state";
import { copyText } from "@/lib/clipboard";
import { notify } from "@/lib/notifications";
import { quoteAttachment } from "@/lib/quote-attachments";
import type { TutorFocus, TutorOpening } from "@/lib/tutor-focus";
import { navigateTask } from "@/lib/workspace-scope";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { IconButton } from "@/shared/ui/IconButton";

const ABOUT_THIS = ["Explain this in plain words", "Give me an example", "Quiz me on this"];
const ABOUT_THE_DAY = ["What should I do first here?", "Help me plan today"];

function focusText(focus: TutorFocus) {
  return [focus.title, focus.detail].filter(Boolean).join("\n");
}

/**
 * Ask the tutor without leaving the page (prototype `.drawer`). It is an
 * ordinary conversation, kept in the history, in a runtime of its own so the
 * page's conversation is never switched underneath the learner.
 */
export default function TutorDrawer({ opening, open, onClose }: { opening: TutorOpening; open: boolean; onClose: () => void }) {
  return <TutorRuntime><Conversation opening={opening} open={open} onClose={onClose} /></TutorRuntime>;
}

export function TutorRuntime({ children }: { children: ReactNode }) {
  return (
    <ChatStateAdapterProvider aside>
      <QuizFollowupProvider>
        <GeogebraTabProvider>{children}</GeogebraTabProvider>
      </QuizFollowupProvider>
    </ChatStateAdapterProvider>
  );
}

function Conversation({ opening, open, onClose }: { opening: TutorOpening; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [sentFocus, setSentFocus] = useState("");
  // Held here, above the panel: a half-written question is there when it opens again.
  const [draft, setDraft] = useState("");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      placement="right"
      keeps
      title={t("Ask the tutor") as string}
      closeLabel={t("Close") as string}
      icon={<TutorMark size={28} />}
      actions={<TutorActions onLeave={onClose} onNew={() => setSentFocus("")} />}
      bodyClassName="flex min-h-0 flex-1 flex-col"
    >
      <TutorConversation opening={opening} sentFocus={sentFocus} onSentFocus={setSentFocus} draft={draft} onDraft={setDraft} />
    </Dialog>
  );
}

/** Start over, or carry on in the chat page. */
export function TutorActions({ onLeave, onNew }: { onLeave?: () => void; onNew: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, newSession } = useChatStateAdapter();
  const openFull = () => {
    onLeave?.();
    navigateTask(state.sessionId ? `/chat/${encodeURIComponent(state.sessionId)}` : "/chat", router.push);
  };
  return (
    <>
      {state.messages.length ? (
        <IconButton size="sm" label={t("New conversation") as string} disabled={state.isStreaming}
          icon={<Plus size={16} strokeWidth={1.8} aria-hidden="true" />}
          onClick={() => { newSession(); onNew(); }} />
      ) : null}
      <IconButton size="sm" label={t("Open the full conversation") as string} icon={<Maximize2 size={15} strokeWidth={1.8} aria-hidden="true" />} onClick={openFull} />
    </>
  );
}

/** What is being looked at, the conversation, and the box to ask in. */
export function TutorConversation({
  opening,
  sentFocus,
  onSentFocus,
  draft,
  onDraft: setDraft,
}: {
  opening: TutorOpening;
  /** What the tutor already has: the same passage is not sent twice in a row. */
  sentFocus: string;
  onSentFocus: (focus: string) => void;
  draft: string;
  onDraft: (draft: string) => void;
}) {
  const { t } = useTranslation();
  const chat = useChatStateAdapter();
  const { state, sendMessage, submitUserReply, cancelStreamingTurn } = chat;
  useWorkspaceChatActions();
  const [focus, setFocus] = useState<TutorFocus | null>(null);
  const [seen, setSeen] = useState(0);
  if (seen !== opening.id) {
    setSeen(opening.id);
    setFocus(opening.focus);
  }
  const { prompt } = opening;
  useEffect(() => {
    if (prompt) setDraft(prompt);
  }, [opening.id, prompt, setDraft]);
  const messages = state.messages;
  const last = messages[messages.length - 1];
  const awaiting = hasPendingAskUser(last?.events);
  const { containerRef, endRef, shouldAutoScrollRef, handleScroll } = useChatAutoScroll({
    hasMessages: messages.length > 0,
    isStreaming: state.isStreaming,
    composerHeight: 0,
    messageCount: messages.length,
    lastMessageContent: last?.content,
    lastEventCount: last?.events?.length,
  });

  const send = useCallback((text: string) => {
    const content = text.trim();
    if (!content) return;
    const ask = () => {
      const about = focus ? focusText(focus) : "";
      const quote = about && about !== sentFocus ? quoteAttachment(about) : null;
      sendMessage(content, quote ? [{ type: quote.type, filename: quote.filename, base64: quote.base64, mime_type: quote.mimeType }] : undefined);
      if (quote) onSentFocus(about);
      shouldAutoScrollRef.current = true;
    };
    setDraft("");
    if (!awaiting) {
      ask();
      return;
    }
    // The tutor is waiting for an answer: what was typed is that answer.
    submitUserReply({ text: content }).then((sent) => {
      if (sent) return;
      notify(t(REPLY_SENT_AS_NEW_MESSAGE));
      ask();
    }).catch(() => {
      notify(t(COMMAND_CONFIRMATION_FAILED), { tone: "error" });
      setDraft(content);
    });
  }, [awaiting, focus, onSentFocus, sendMessage, sentFocus, setDraft, shouldAutoScrollRef, submitUserReply, t]);

  const busy = state.isStreaming && !awaiting;
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!busy) send(draft);
  };
  const quick = focus ? ABOUT_THIS : ABOUT_THE_DAY;

  return (
    <>
      <p className="flex shrink-0 items-start gap-2 border-b border-[var(--border-soft)] bg-[var(--surface-subtle)] px-5 py-2.5 text-[13px] text-[var(--muted-foreground)]">
        <Eye size={14} strokeWidth={1.8} aria-hidden="true" className="mt-[3px] shrink-0" />
        <span className="line-clamp-2 min-w-0 flex-1">
          {t("Looking at: {{title}}", { title: focus ? (focus.title || focus.detail) : opening.page ? t(opening.page) : "" })}
        </span>
        {focus ? (
          <button type="button" aria-label={t("Do not send what I am looking at") as string} onClick={() => setFocus(null)}
            className="-mr-1 grid h-5 w-5 shrink-0 place-items-center rounded-xs hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            <X size={13} aria-hidden="true" />
          </button>
        ) : null}
      </p>
      <div ref={containerRef} onScroll={handleScroll} data-chat-scroll-root="true"
        className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-[14px] [overflow-anchor:none]">
        {messages.length ? (
          <ChatMessageList
            messages={messages}
            isStreaming={state.isStreaming}
            sessionId={state.sessionId}
            language={state.language}
            onCopyAssistantMessage={(content) => copyText(content)}
            onRegenerateMessage={chat.regenerateLastMessage}
            canResendLastTurn={state.lastTurnFailed}
            onResendLastTurn={chat.resendLastMessage}
            onDeleteTurn={chat.deleteTurn}
            onDiscardFailedSubmission={chat.discardFailedSubmission}
            onRetryFailedSubmission={chat.retryFailedSubmission}
            selectedBranches={state.selectedBranches}
            onEditMessage={chat.editMessage}
            onSwitchBranch={chat.switchBranch}
            onSubmitUserReply={submitUserReply}
            showModeBadge={false}
            compactActions
          />
        ) : (
          <div className="flex gap-2.5">
            <TutorMark size={28} />
            <div className="min-w-0 flex-1">
              <p className="leading-relaxed">{t("Stuck on something here? Just ask: I know where you are and what you got wrong.")}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {quick.map((item) => (
                  <Button key={item} variant="secondary" size="sm" onClick={() => send(t(item) as string)}>{t(item)}</Button>
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} className="h-px" />
        <BackToLatest />
      </div>
      <div className="shrink-0 border-t border-[var(--border-soft)] px-5 pb-4 pt-3">
        <div className="rounded-md border border-[var(--input)] bg-[var(--card)] px-2.5 py-2 shadow-[var(--shadow-control)] focus-within:border-[var(--brand)] focus-within:ring-[3px] focus-within:ring-[var(--ring-soft)]">
          <textarea data-autofocus rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown}
            placeholder={t("Ask the tutor; what you are looking at goes along") as string} aria-label={t("Ask the tutor") as string}
            className="dt-tutor-input block max-h-40 w-full resize-none bg-transparent text-[14px] leading-relaxed outline-none" />
          <div className="flex items-center gap-2">
            <span className="ml-auto text-[12px] text-[var(--muted-foreground)] max-md:hidden">{t("Enter to send")}</span>
            {busy ? (
              <Button variant="secondary" size="sm" className="ml-auto md:ml-0" onClick={cancelStreamingTurn}>
                <Square size={12} aria-hidden="true" />{t("Stop")}
              </Button>
            ) : (
              <Button variant="primary" size="sm" className="ml-auto md:ml-0" disabled={!draft.trim()} onClick={() => send(draft)}>
                {state.isStreaming ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Send size={13} aria-hidden="true" />}{t("Send")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
