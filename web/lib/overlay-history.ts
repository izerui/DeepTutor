/**
 * The back button (and a phone's back gesture) closes what is on top — a
 * dialog, a drawer, a sheet — before it leaves the page.
 *
 * While anything is open, one extra entry of the same address, the "guard",
 * stands in the history: going back lands on the page itself and closes the
 * topmost layer; if another is still open the guard is put back. Closing with
 * a button leaves the guard where it is — taking it away means going back,
 * which would race a navigation started by that same button. The next layer
 * reuses it, a new address takes it over, and a step back or forward that only
 * finds it goes one further, so nobody has to press twice.
 *
 * Every write to the history passes through here, so it is always known
 * whether the entry one stands on is the guard; asking at `popstate` would be
 * too late, one has already left it.
 */
interface Layer {
  /** Asked to close: it may, or may ask first, or may stay (busy). */
  close: () => void;
  escape: boolean;
  back: boolean;
}

const GUARD = "dtGuard";
/** Which step an entry is, counted from where the tab began; the guard shares its page's. */
const INDEX = "dtIndex";
/** Long enough for the layer that closed to be gone. */
const SETTLE_MS = 120;

const layers: Layer[] = [];
let here = { guard: false, href: "", index: 0 };
let installed: Window | null = null;
let pushing = false;
const writes = new Set<() => void>();

/** Told after every new or rewritten entry. */
export function onHistoryWrite(listener: () => void): void {
  writes.add(listener);
}

function read(target: Window) {
  const state = (target.history.state ?? {}) as Record<string, unknown>;
  return { guard: Boolean(state[GUARD]), href: target.location.href, index: Number(state[INDEX]) || 0 };
}

/** The step one is on: larger after going somewhere, the same after an address was replaced. */
export const historyIndex = () => here.index;
const held = () => layers.some((entry) => entry.back);

function ensureGuard(): void {
  if (!installed || here.guard || !held()) return;
  pushing = true;
  try {
    installed.history.pushState({ ...(installed.history.state as object | null), [GUARD]: true }, "", installed.location.href);
  } finally {
    pushing = false;
  }
}

function settle(): void {
  installed?.setTimeout(ensureGuard, SETTLE_MS);
}

interface LayerOptions {
  /** Escape closes it. */
  escape?: boolean;
  /** The back button closes it. */
  back?: boolean;
  /** The page itself, under anything that opens over it. */
  under?: boolean;
}

/** Puts a layer on top; the function returned takes it away. */
export function pushLayer(close: () => void, { escape = true, back = true, under = false }: LayerOptions = {}): () => void {
  const entry: Layer = { close, escape, back };
  if (under) layers.unshift(entry);
  else layers.push(entry);
  ensureGuard();
  return () => {
    const index = layers.indexOf(entry);
    if (index >= 0) layers.splice(index, 1);
  };
}

export function installOverlayHistory(target: Window): () => void {
  const { history } = target;
  const original = { pushState: history.pushState, replaceState: history.replaceState };
  installed = target;
  here = read(target);

  const write = (kind: "pushState" | "replaceState") => (data: unknown, unused: string, url?: string | URL | null) => {
    let state = data;
    if (!pushing) {
      const { [GUARD]: _, ...rest } = (data ?? {}) as Record<string, unknown>;
      // Rewriting the guard's own entry keeps it one; a new address makes it an ordinary step.
      const same = kind === "replaceState" && here.guard && (url == null || new URL(url, target.location.href).href === here.href);
      const step = kind === "pushState" || (here.guard && !same) ? 1 : 0;
      state = { ...rest, ...(same ? { [GUARD]: true } : null), [INDEX]: here.index + step };
    }
    original[kind].call(history, state, unused, url);
    here = read(target);
    for (const listener of writes) listener();
    if (!here.guard && held()) settle();
  };
  history.pushState = write("pushState");
  history.replaceState = write("replaceState");

  const onPopState = () => {
    const from = here;
    here = read(target);
    // The page and its guard are the two entries of one step.
    if (from.guard === here.guard || from.index !== here.index) return;
    if (here.guard) {
      // Forward onto a guard with nothing open: on to where one was going.
      if (!held()) history.forward();
      return;
    }
    const top = layers.findLast((entry) => entry.back);
    if (top) {
      top.close();
      settle();
    } else history.back();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const top = layers.at(-1);
    if (!top?.escape) return;
    event.preventDefault();
    top.close();
  };
  // Last in line for every key: a menu or field inside the layer that uses
  // Escape itself has had it by then, wherever it listens.
  const queueUp = () => {
    target.removeEventListener("keydown", onKeyDown);
    target.addEventListener("keydown", onKeyDown);
  };
  target.addEventListener("popstate", onPopState);
  target.addEventListener("keydown", queueUp, true);
  return () => {
    target.removeEventListener("popstate", onPopState);
    target.removeEventListener("keydown", queueUp, true);
    target.removeEventListener("keydown", onKeyDown);
    Object.assign(history, original);
    installed = null;
    here = { guard: false, href: "", index: 0 };
  };
}
