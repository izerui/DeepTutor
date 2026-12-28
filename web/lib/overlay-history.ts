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
 *
 * A page with something unsaved can hold one back too (`holdBack`). By then the
 * browser has moved, however many steps that was; nobody else is told, one is
 * put back where one was, and only then is the question asked.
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
/** Which entry it is, guards counted too: how far to go to get back to it. */
const POSITION = "dtPosition";
/** Long enough for the layer that closed to be gone. */
const SETTLE_MS = 120;

const layers: Layer[] = [];
let here = { guard: false, href: "", index: 0, position: 0 };
let installed: Window | null = null;
let pushing = false;
const writes = new Set<() => void>();

/** Told after every new or rewritten entry. */
export function onHistoryWrite(listener: () => void): void {
  writes.add(listener);
}

function read(target: Window) {
  const state = (target.history.state ?? {}) as Record<string, unknown>;
  return { guard: Boolean(state[GUARD]), href: target.location.href, index: Number(state[INDEX]) || 0, position: Number(state[POSITION]) || 0 };
}
/** Asked where a step back or forward leads; null when there is nothing to ask, else asks: true to take it after all. */
type Hold = (to: URL) => (() => Promise<boolean>) | null;
let hold: Hold | null = null;
/** While that question stands no guard is added: it would wipe out the way forward one may be on. */
let questions = 0;

export function holdBack(next: Hold | null): void {
  hold = next;
}

const held = () => layers.some((entry) => entry.back);
const wantsGuard = () => !questions && held();

function ensureGuard(): void {
  if (!installed || here.guard || !wantsGuard()) return;
  pushing = true;
  try {
    installed.history.pushState({ ...(installed.history.state as object | null), [GUARD]: true, [POSITION]: here.position + 1 }, "", installed.location.href);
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
}

/** Puts a layer on top; the function returned takes it away. */
export function pushLayer(close: () => void, { escape = true, back = true }: LayerOptions = {}): () => void {
  const entry: Layer = { close, escape, back };
  layers.push(entry);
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
      state = { ...rest, ...(same ? { [GUARD]: true } : null), [INDEX]: here.index + step, [POSITION]: here.position + Number(kind === "pushState") };
    }
    original[kind].call(history, state, unused, url);
    here = read(target);
    for (const listener of writes) listener();
    if (!here.guard && wantsGuard()) settle();
  };
  history.pushState = write("pushState");
  history.replaceState = write("replaceState");

  /** On the way back to the entry one was held at, and what to do there. */
  let returning: { home: number; arrive: () => void } | null = null;
  let released = false;
  const onPopState = (event: PopStateEvent) => {
    const from = here;
    here = read(target);
    if (returning) {
      event.stopImmediatePropagation();
      const { home, arrive } = returning;
      // Pressed again meanwhile: still not there.
      if (here.position !== home) history.go(home - here.position);
      else {
        returning = null;
        arrive();
      }
      return;
    }
    // An entry the browser made itself (a link to a place in the page) is one further on.
    if ((target.history.state as Record<string, unknown> | null)?.[POSITION] === undefined) {
      here = { ...here, index: from.index + 1, position: from.position + 1 };
      return;
    }
    const ask = !released && from.index !== here.index && from.position !== here.position ? hold?.(new URL(here.href)) : null;
    released = false;
    if (ask) {
      event.stopImmediatePropagation();
      const to = here.position;
      returning = {
        home: from.position,
        arrive: () => {
          questions += 1;
          void ask().then((yes) => {
            questions -= 1;
            if (yes) {
              released = true;
              history.go(to - here.position);
            } else settle();
          });
        },
      };
      history.go(from.position - to);
      return;
    }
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
    here = { guard: false, href: "", index: 0, position: 0 };
  };
}
