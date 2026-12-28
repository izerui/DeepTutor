/**
 * Asking before something that cannot be taken back. One host (ConfirmHost, in
 * the root layout) draws the question; anything can ask it and await the answer.
 *
 * Anything that *can* be taken back does not ask: it happens, and the message
 * that says so offers "Undo" (`notify(..., { action })`).
 */
export interface ConfirmRequest {
  /** What is about to happen, as a question. */
  title: string;
  /** What goes, and what stays. */
  body?: string;
  /** The act itself, e.g. "Delete this course"; never a bare "OK". */
  confirmLabel: string;
  /** The way back, when "Cancel" would leave open what is being cancelled. */
  cancelLabel?: string;
  /** Default true: the button is red. */
  danger?: boolean;
  /** For what takes much with it: the button waits until this name is typed. */
  requireText?: string;
}

type Host = (request: ConfirmRequest) => Promise<boolean>;
let host: Host | null = null;

export function setConfirmHost(next: Host | null): void {
  host = next;
}

/** A question written as one text: up to its question mark is the title, the rest explains it. */
function split(text: string): Pick<ConfirmRequest, "title" | "body"> {
  const match = text.match(/^([^?？]*[?？])\s*([\s\S]*)$/);
  return match ? { title: match[1], body: match[2] || undefined } : { title: text };
}

export function confirmAction(request: ConfirmRequest): Promise<boolean>;
export function confirmAction(text: string, confirmLabel: string, more?: Pick<ConfirmRequest, "danger" | "requireText">): Promise<boolean>;
export function confirmAction(request: ConfirmRequest | string, confirmLabel = "", more: Pick<ConfirmRequest, "danger" | "requireText"> = {}): Promise<boolean> {
  const full = typeof request === "string" ? { ...split(request), confirmLabel, ...more } : request;
  if (host) return host(full);
  // No host (a page outside the app frame): the browser's own question.
  return Promise.resolve(window.confirm(typeof request === "string" ? request : [full.title, full.body].filter(Boolean).join("\n\n")));
}
