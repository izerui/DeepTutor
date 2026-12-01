"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { TutorFace, type TutorFaceKind } from "@/components/common/TutorFace";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { navigateTask } from "@/lib/workspace-scope";

const FACES: TutorFaceKind[] = ["tutor", "solve", "guide", "quiz", "research", "viz"];

const EXAMPLES = [
  "Explain this concept to me step by step",
  "Quiz me on what I learned today",
  "Help me plan this week's study",
];

/**
 * Home hero: "what do you want to learn today?" with an ask box. The question
 * is handed to Chat as a prefilled message (the learner presses send there),
 * using the same pending-prompt hand-off as Settings and Course Study.
 */
export default function HomeHero() {
  const { t } = useTranslation();
  const router = useRouter();
  const [text, setText] = useState("");
  // Without model access Chat is locked; asking here would only lead there.
  const locked = !useCapabilityAccess().has("llm");

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const value = text.trim();
    if (!value || locked) return;
    setPendingPrompt(value, "chat");
    navigateTask("/chat", router.push);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <section className="flex flex-col items-center px-6 pb-10 pt-12 text-center" data-testid="home-hero">
      <div className="flex">
        {FACES.map((kind, index) => (
          <span
            key={kind}
            className={`rounded-full ring-[3px] ring-[var(--background)] ${index ? "-ml-2.5" : ""}`}
          >
            <TutorFace kind={kind} size={52} />
          </span>
        ))}
      </div>
      <h1 className="mt-5 font-serif text-[40px] font-bold leading-tight text-[var(--foreground)] md:text-[48px]">
        {t("What do you want to learn today?")}
      </h1>
      <p className="mt-2 text-[16px] text-[var(--muted-foreground)]">
        {t("Ask a question, read your own material, or pick up where your mastery path left off.")}
      </p>
      <form
        onSubmit={submit}
        className="mt-6 w-full max-w-[760px] rounded-[22px] border border-[var(--border)] bg-[var(--card)] px-5 pb-3 pt-4 text-left shadow-[0_8px_30px_rgba(60,50,30,0.05)]"
      >
        <label htmlFor="home-ask" className="sr-only">
          {t("What do you want to learn today?")}
        </label>
        <textarea
          id="home-ask"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={4000}
          disabled={locked}
          placeholder={t("For example: why does differentiating e^y give an extra y'?") as string}
          className="w-full resize-none bg-transparent text-[16px] leading-relaxed text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)] disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[var(--muted-foreground)]">
            {locked
              ? t("Locked — contact your administrator to get access.")
              : t("Opens in Chat so you can review it before sending.")}
          </span>
          <button
            type="submit"
            disabled={locked || !text.trim()}
            aria-label={t("Start a conversation") as string}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <ArrowUp size={18} strokeWidth={2} />
          </button>
        </div>
      </form>
      <div className="mt-4 flex max-w-[800px] flex-wrap justify-center gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={locked}
            onClick={() => setText(t(example) as string)}
            className="h-[34px] rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 text-[13px] text-[var(--foreground)] transition-colors hover:border-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t(example)}
          </button>
        ))}
      </div>
    </section>
  );
}
