import { onHistoryWrite } from "@/lib/overlay-history";

/**
 * Coming back to a page puts one where one was: the scroll position of the
 * page's own scroller (the browser only restores the window's, and nothing
 * here scrolls the window), and the row a list had open.
 *
 * Kept in memory by address, for this visit. Only going back or forward
 * restores; following a link starts at the top.
 */
const SCROLLER = "[data-feature-page]";
const WAIT_MS = 4000;
const HOLD_MS = 600;

const places = new Map<string, { top?: number; row?: string }>();
const here = () => window.location.pathname + window.location.search;
let arrived = "";
let last = { path: "", address: "" };
let restoring = 0;

function keep(part: { top?: number; row?: string }): void {
  places.set(here(), { ...places.get(here()), ...part });
}

/** The row this list had open when one left it; null when one did not come back to it. */
export function returnedRow(): string | null {
  return typeof window !== "undefined" && arrived === here() ? places.get(arrived)?.row ?? null : null;
}

export function rememberRow(row: string): void {
  keep({ row });
}

function stop(): void {
  window.cancelAnimationFrame(restoring);
  restoring = 0;
}

/**
 * The page is drawn after the address changes, its list after that, and a list
 * may first show what it had; so the place is held for a moment once reached.
 */
function restore(top: number, leaving: ReadonlySet<Element>): void {
  const started = performance.now();
  const step = () => {
    const waited = performance.now() - started;
    const scroller = [...document.querySelectorAll(SCROLLER)].find((element) => !leaving.has(element));
    const reached = scroller && scroller.scrollHeight - scroller.clientHeight >= top;
    if (reached) scroller.scrollTop = top;
    if (waited < (reached ? HOLD_MS : WAIT_MS)) restoring = window.requestAnimationFrame(step);
    else restoring = 0;
  };
  restoring = window.requestAnimationFrame(step);
}

export function installReturnPlace(target: Window): void {
  const now = () => ({ path: target.location.pathname, address: here() });
  last = now();
  onHistoryWrite(() => {
    last = now();
  });
  let traversing = false;
  target.addEventListener("popstate", () => {
    const from = last;
    last = now();
    // Only a layer closed: the page did not move.
    if (from.address === last.address) return;
    stop();
    arrived = here();
    traversing = true;
    target.setTimeout(() => {
      traversing = false;
    });
    const top = places.get(arrived)?.top;
    if (top) restore(top, new Set(from.path === last.path ? [] : document.querySelectorAll(SCROLLER)));
  });
  target.addEventListener("dt:route-start", () => {
    if (traversing) return;
    arrived = "";
    stop();
  });
  target.document.addEventListener("scroll", (event) => {
    if (!restoring && event.target instanceof Element && event.target.matches(SCROLLER)) keep({ top: event.target.scrollTop });
  }, { capture: true, passive: true });
  // Whoever starts moving by hand has decided where to look.
  for (const kind of ["wheel", "touchmove", "keydown", "pointerdown"]) target.addEventListener(kind, stop, { capture: true, passive: true });
}
