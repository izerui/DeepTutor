/**
 * What the learner is looking at, so a question asked from the tutor drawer
 * (⌘J) arrives with it. A page says so with `useTutorFocus`; the innermost,
 * most recently mounted one wins, and leaving the page takes it back.
 */
import { useEffect, useRef, type RefObject } from "react";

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

/** What the learner marked on the page; what they typed in a field does not count. */
export function selectedText(): string {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return "";
  const node = selection.anchorNode;
  const element = node instanceof Element ? node : node?.parentElement;
  if (!element?.closest("main") || element.closest("input, textarea, [contenteditable='true']")) return "";
  return selection.toString().trim();
}

/** The tutor column of a study page, when there is room for it on screen. */
export function visibleTutorPane(): HTMLElement | null {
  const pane = document.querySelector<HTMLElement>("[data-tutor-pane]");
  return pane && pane.getClientRects().length ? pane : null;
}

/** What was asked for, with what is marked on the page quoted above it: ready for a composer. */
function askedText(request: TutorRequest): string {
  const marked = request.focus?.detail ?? selectedText();
  return [marked ? `> ${marked.replace(/\n+/g, "\n> ")}\n` : "", request.prompt ?? ""].filter(Boolean).join("\n");
}

/**
 * A page's own tutor column answers "Ask the tutor" and ⌘J in the drawer's
 * place: the caret goes to it, with what was asked for or marked on the page.
 */
export function useOwnTutorPane(root: RefObject<HTMLElement | null>, fill: (text: string) => void) {
  const latest = useRef(fill);
  useEffect(() => {
    latest.current = fill;
  });
  useEffect(() => onOpenTutor((request) => {
    if (!root.current || visibleTutorPane() !== root.current) return;
    const text = askedText(request);
    if (text) latest.current(text);
    root.current.querySelector<HTMLElement>("textarea, [contenteditable='true']")?.focus();
  }), [root]);
}

let closedPane: ((text: string) => void) | null = null;

/** The same column while it is closed: asking opens it instead of the drawer. Pass null while it is open. */
export function useClosedTutorPane(open: ((text: string) => void) | null) {
  const latest = useRef(open);
  useEffect(() => {
    latest.current = open;
  });
  const closed = open !== null;
  useEffect(() => {
    if (!closed) return;
    const run = (text: string) => latest.current?.(text);
    closedPane = run;
    return () => {
      if (closedPane === run) closedPane = null;
    };
  }, [closed]);
}

/** Opens the page's own column, when it has one that is closed. */
export function openClosedTutorPane(request: TutorRequest): boolean {
  if (!closedPane) return false;
  closedPane(askedText(request));
  return true;
}
