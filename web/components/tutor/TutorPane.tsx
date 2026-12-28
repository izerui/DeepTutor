"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { TutorMark } from "@/components/common/Marks";
import { onOpenTutor, selectedText, visibleTutorPane, type TutorFocus, type TutorOpening } from "@/lib/tutor-focus";
import { TutorActions, TutorConversation, TutorRuntime } from "./TutorDrawer";

/**
 * The tutor beside what is being studied (prototype study.html, right column):
 * the same conversation as the drawer, always open, following the page. ⌘J
 * puts the caret here instead of opening the drawer.
 */
export default function TutorPane({ focus, title }: { focus: TutorFocus; title?: string }) {
  return <TutorRuntime><Pane focus={focus} title={title} /></TutorRuntime>;
}

function Pane({ focus, title }: { focus: TutorFocus; title?: string }) {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const [sentFocus, setSentFocus] = useState("");
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<TutorOpening>({ id: 1, prompt: "", focus, page: null });
  // Moving on to the next lesson or page moves what a question is about.
  const key = `${focus.title}\n${focus.detail ?? ""}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setAsked((previous) => ({ id: previous.id + 1, prompt: "", focus, page: null }));
  }
  const latest = useRef(focus);
  useEffect(() => {
    latest.current = focus;
  });
  useEffect(() => onOpenTutor((request) => {
    if (visibleTutorPane() !== root.current) return;
    const marked = request.focus ? "" : selectedText();
    setAsked((previous) => ({
      id: previous.id + 1,
      prompt: request.prompt ?? "",
      focus: request.focus ?? (marked ? { title: latest.current.title, detail: marked } : latest.current),
      page: null,
    }));
    root.current?.querySelector("textarea")?.focus();
  }), []);
  return (
    <aside ref={root} data-tutor-pane aria-label={t("Ask the tutor") as string} className="dt-study-tutor">
      <header className="flex min-h-14 shrink-0 items-center gap-2.5 border-b border-[var(--border-soft)] py-2 pl-5 pr-3">
        <TutorMark size={28} />
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{title ?? t("Tutor")}</h2>
        <TutorActions onNew={() => setSentFocus("")} />
      </header>
      <TutorConversation opening={asked} sentFocus={sentFocus} onSentFocus={setSentFocus} draft={draft} onDraft={setDraft} />
    </aside>
  );
}
