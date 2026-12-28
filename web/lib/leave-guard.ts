import i18n from "i18next";

import { confirmAction } from "@/lib/confirm";
import { holdBack } from "@/lib/overlay-history";

/**
 * Leaving a page with something unsaved on it asks first, whichever way one
 * leaves: a link, a jump made in code (`leaveTo`, `navigateTask`), the back
 * button, closing the tab. A page registers while it has changes; a layer over
 * the page while it is open, and says when asked whether anything was written.
 */
interface Guard {
  /** Still there after going to this path (another page of the settings). */
  keeps?: (pathname: string) => boolean;
  /** Whether there is anything to lose right now; without it, there is. */
  unsaved?: () => boolean;
  /** Asks in the page's own words (offering to save, say); true to leave. */
  ask?: () => Promise<boolean>;
}

const guards = new Set<Guard>();
/** The question on screen, and whom it is about. */
let asked: { among: Guard[]; drop: () => void } | null = null;
/** One has said "leave": nothing asks again on the way out. */
let leaving = false;

const lost = (pathname?: string) => [...guards].filter((guard) => (guard.unsaved?.() ?? true) && !(pathname !== undefined && guard.keeps?.(pathname)));

const askPlainly = () => confirmAction({
  title: i18n.t("Some changes here are not saved"),
  body: i18n.t("Leaving loses them."),
  confirmLabel: i18n.t("Leave without saving"),
  cancelLabel: i18n.t("Keep editing"),
});

async function ask(among: Guard[]): Promise<boolean> {
  if (asked) return false;
  // The page may go while its question stands unanswered; then nobody is leaving through it.
  const dropped = new Promise<false>((resolve) => {
    asked = { among, drop: () => resolve(false) };
  });
  try {
    return await Promise.race([(among.find((guard) => guard.ask)?.ask ?? askPlainly)(), dropped]);
  } finally {
    asked = null;
  }
}

/** Runs `go` unless it would lose something and one decides to stay. */
export function leaveTo(path: string, go: () => void): void {
  const among = lost(new URL(path, window.location.href).pathname);
  if (!among.length) go();
  else void ask(among).then((yes) => {
    if (yes) pass(go);
  });
}

/** Runs `go`, which puts something else in the place of what is being edited here: another row's detail. */
export function leaveCurrent(go: () => void): void {
  const among = lost();
  if (!among.length) go();
  else void ask(among).then((yes) => {
    if (yes) pass(go);
  });
}

function pass(go: () => void): void {
  leaving = true;
  go();
  window.setTimeout(() => {
    leaving = false;
  });
}

function onClick(event: MouseEvent): void {
  if (leaving || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  const url = new URL(link.href, window.location.href);
  // Another site unloads the page: the browser asks itself.
  if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
  const among = lost(url.pathname);
  if (!among.length) return;
  event.preventDefault();
  event.stopPropagation();
  void ask(among).then((yes) => {
    // The link's own click again: it may do more than navigate.
    if (yes) pass(() => (link.isConnected ? link.click() : window.location.assign(link.href)));
  });
}

function onBeforeUnload(event: BeforeUnloadEvent): void {
  if (leaving || !lost().length) return;
  event.preventDefault();
  event.returnValue = "";
}

export function guardLeaving(guard: Guard): () => void {
  if (!guards.size) {
    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    holdBack((to) => {
      const among = lost(to.pathname);
      return leaving || !among.length ? null : () => ask(among);
    });
  }
  guards.add(guard);
  return () => {
    guards.delete(guard);
    if (asked?.among.includes(guard)) asked.drop();
    if (guards.size) return;
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("beforeunload", onBeforeUnload);
    holdBack(null);
  };
}
