"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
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
  const [opening, startOpening] = useTransition();
  const input = useRef<HTMLTextAreaElement>(null);
  const prompt = t("For example: why does differentiating e^y give an extra y'?") as string;
  // Without model access Chat is locked; asking here would only lead there.
  const locked = !useCapabilityAccess().has("llm");
  useEffect(() => {
    const el = input.current;
    if (!el || locked) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const words = [prompt, ...EXAMPLES.map(key => String(t(key)))].map(value => Array.from(value));
    let timer: ReturnType<typeof setTimeout>;
    let index = 0, length = 0, deleting = false;
    function tick() {
      if (!el || reduce?.matches || document.hidden || el.value || el === document.activeElement) return;
      const word = words[index];
      length += deleting ? -1 : 1;
      el.placeholder = word.slice(0, length).join("");
      let wait = deleting ? 28 : 70;
      if (length >= word.length) { deleting = true; wait = 2200; }
      if (!length) { deleting = false; index = (index + 1) % words.length; wait = 400; }
      timer = setTimeout(tick, wait);
    }
    const restart = () => {
      clearTimeout(timer);
      el.placeholder = prompt;
      length = 0;
      deleting = false;
      timer = setTimeout(tick, 1200);
    };
    restart();
    el.addEventListener("focus", restart);
    el.addEventListener("blur", restart);
    document.addEventListener("visibilitychange", restart);
    reduce?.addEventListener?.("change", restart);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("focus", restart);
      el.removeEventListener("blur", restart);
      document.removeEventListener("visibilitychange", restart);
      reduce?.removeEventListener?.("change", restart);
    };
  }, [locked, prompt, t]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const value = text.trim();
    if (!value || locked || opening) return;
    setPendingPrompt(value, "chat");
    startOpening(() => navigateTask("/chat", router.push));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <section className="dt-home-hero flex flex-col items-center px-5 py-6 text-center md:px-6 md:pb-10 md:pt-11" data-testid="home-hero">
      <div className="dt-grid-plane" aria-hidden="true"><i /></div>
      <i className="dt-meteor" aria-hidden="true" />
      <i className="dt-meteor" aria-hidden="true" />
      <div className="flex">
        {FACES.map((kind, index) => (
          <span
            key={kind}
            className={`rounded-full ring-[3px] ring-[var(--background)] ${index ? "-ml-2.5" : ""}`}
          >
            <TutorFace kind={kind} size={60} />
          </span>
        ))}
      </div>
      <h1 aria-label={t("What do you want to learn today?")} className="mt-4 font-serif text-[28px] font-bold leading-tight text-[var(--foreground)] md:mt-5 md:text-[52px]">
        {String(t("What do you want to learn today?")).split(/(\s+)/).map((word, index) =>
          /^\s+$/.test(word) ? word : <span key={index} aria-hidden="true" className="inline-block">
            {Array.from(word).map((char, i) =>
              <span key={i} className="dt-heading-letter" style={{animationDelay: `${(index / 2 + i) * 45}ms`}}>{char}</span>
            )}
          </span>
        )}
      </h1>
      <p className="mt-2 text-[16px] text-[var(--muted-foreground)]">
        {t("Ask a question, read your own material, or pick up where your mastery path left off.")}
      </p>
      <form
        onSubmit={submit}
        aria-busy={opening}
        className="mt-6 w-full max-w-[780px] rounded-lg border border-[var(--border-soft)] bg-card px-5 pb-3 pt-4 text-left shadow-[var(--shadow-card)]"
      >
        <label htmlFor="home-ask" className="sr-only">
          {t("What do you want to learn today?")}
        </label>
        <textarea
          id="home-ask"
          ref={input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={4000}
          disabled={locked}
          readOnly={opening}
          placeholder={prompt}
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
            disabled={locked || opening || !text.trim()}
            aria-label={t("Start a conversation") as string}
            className="dt-home-send ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground enabled:hover:bg-[var(--primary-hover)] disabled:opacity-60"
          >
            {opening ? <Loader2 size={18} className="motion-safe:animate-spin" /> : <ArrowUp size={18} strokeWidth={2} />}
          </button>
        </div>
      </form>
      <div className="mt-4 flex max-w-[800px] flex-wrap justify-center gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={locked || opening}
            onClick={() => setText(t(example) as string)}
            className="min-h-[34px] rounded-sm border border-border bg-card px-3.5 text-[13px] text-foreground transition-colors hover:border-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t(example)}
          </button>
        ))}
      </div>
    </section>
  );
}
