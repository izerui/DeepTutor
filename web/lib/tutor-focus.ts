/**
 * What the learner is looking at, so a question asked from the tutor drawer
 * (⌘J) arrives with it. A page says so with `useTutorFocus`; the innermost,
 * most recently mounted one wins, and leaving the page takes it back.
 */
import { useEffect } from "react";

export interface TutorFocus {
  /** Shown in the drawer: “Looking at: …”. */
  title: string;
  /** A few lines the tutor needs to answer without asking back. */
  detail?: string;
}

export interface TutorRequest {
  /** Put in the composer, for the learner to read and send. */
  prompt?: string;
  /** Overrides the page's own focus, e.g. a question the button sits on. */
  focus?: TutorFocus;
}

/** One opening of the drawer. */
export interface TutorOpening {
  id: number;
  prompt: string;
  focus: TutorFocus | null;
  /** A page name only: shown, but not worth sending as context. */
  page: string | null;
}

let entries: { focus: TutorFocus }[] = [];
const OPEN_EVENT = "deeptutor:open-tutor";

export function currentTutorFocus(): TutorFocus | null {
  return entries[entries.length - 1]?.focus ?? null;
}

export function useTutorFocus(title: string | null | undefined, detail?: string) {
  useEffect(() => {
    if (!title?.trim()) return;
    const entry = { focus: { title: title.trim(), detail: detail?.trim() || undefined } };
    entries = [...entries, entry];
    return () => {
      entries = entries.filter((item) => item !== entry);
    };
  }, [title, detail]);
}

/** Opens the drawer (or closes it again when called with `toggle`). */
export function openTutor(request: TutorRequest & { toggle?: boolean } = {}) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: request }));
}

export function onOpenTutor(run: (request: TutorRequest & { toggle?: boolean }) => void) {
  const listen = (event: Event) => run((event as CustomEvent<TutorRequest & { toggle?: boolean }>).detail ?? {});
  window.addEventListener(OPEN_EVENT, listen);
  return () => window.removeEventListener(OPEN_EVENT, listen);
}
