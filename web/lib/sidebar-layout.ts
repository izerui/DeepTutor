/**
 * Conversation-column arrangement the user owns: the hand-dragged order of the
 * chat history and which of its groups are folded.
 *
 * The arrangement is a *view* preference, not account data — it belongs to the
 * machine you arranged it on, so it lives in localStorage next to the existing
 * ``deeptutor.sidebar.*`` keys rather than in the profile. Every function here
 * is pure and SSR-safe; the two storage helpers are the only place that touches
 * ``window``.
 */

import { browserStorage } from "@/shared/storage";

export const SESSION_ORDER_STORAGE_KEY = "deeptutor.sidebar.sessionOrder";
export const COLLAPSED_GROUPS_STORAGE_KEY = "deeptutor.sidebar.collapsedGroups";

/**
 * Add every id of ``reference`` that ``base`` is missing, each one landing
 * directly after the nearest reference id already present.
 *
 * This is what keeps an arrangement meaningful when the set behind it moves:
 * a feature shipped after the arrangement was saved, or a conversation that
 * scrolled out of the window the user dragged in, ends up beside the entry it
 * belongs next to instead of dumped at one end of the list.
 */
function weaveMissing(
  base: readonly string[],
  reference: readonly string[],
): string[] {
  const woven = [...base];
  const present = new Set(woven);
  for (let index = 0; index < reference.length; index += 1) {
    const id = reference[index];
    if (present.has(id)) continue;
    let at = 0;
    for (let back = index - 1; back >= 0; back -= 1) {
      const anchor = woven.indexOf(reference[back]);
      if (anchor >= 0) {
        at = anchor + 1;
        break;
      }
    }
    woven.splice(at, 0, id);
    present.add(id);
  }
  return woven;
}

/** Move ``ids[from]`` to index ``to``, returning a new array. */
export function moveItem(
  ids: readonly string[],
  from: number,
  to: number,
): string[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= ids.length ||
    to >= ids.length
  ) {
    return [...ids];
  }
  const next = [...ids];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/**
 * Rewrite only the slots ``section`` occupies, in the new order given.
 *
 * Everything outside the section keeps its exact index, which is what lets one
 * list be dragged without disturbing the entries interleaved with it — the
 * folded features in the nav order, the conversations outside the recents
 * window in the chat order. Returns null when the two do not describe the same
 * set, so a stale drag can be dropped rather than scramble the order.
 */
function refillSlots(
  order: readonly string[],
  section: ReadonlySet<string>,
  nextSection: readonly string[],
): string[] | null {
  const slots: number[] = [];
  order.forEach((id, index) => {
    if (section.has(id)) slots.push(index);
  });
  if (slots.length !== nextSection.length) return null;
  const filled = [...order];
  slots.forEach((slot, position) => {
    filled[slot] = nextSection[position];
  });
  return filled;
}

/**
 * Apply a hand-dragged order to a server-ordered list.
 *
 * Arranged rows fill the slots they already occupy in the server's list, in
 * the order the user gave them; rows the user never touched stay exactly where
 * recency put them. So a new conversation arrives at the top because it is the
 * newest — not because arranging the list once pushed everything else below
 * every future chat, which would quietly evict the arrangement from a recents
 * window a few chats later.
 */
export function applyManualOrder<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  order: readonly string[],
): T[] {
  if (order.length === 0) return [...items];
  const rank = new Map<string, number>();
  order.forEach((id, index) => rank.set(id, index));
  const arranged = items
    .filter((item) => rank.has(keyOf(item)))
    .sort((left, right) => rank.get(keyOf(left))! - rank.get(keyOf(right))!);
  let next = 0;
  return items.map((item) => (rank.has(keyOf(item)) ? arranged[next++] : item));
}

/**
 * Fold a freshly dragged order into the stored one.
 *
 * A drag only ever speaks for the rows that were on screen. Rows that were
 * filtered out or cut off by the recents window are still arranged, so they
 * survive the merge by rejoining next to the row they were stored beside.
 */
export function mergeManualOrder(
  stored: readonly string[],
  nextVisible: readonly string[],
): string[] {
  const visible = new Set(nextVisible);
  const storedIds = new Set(stored);
  const arranged = nextVisible.filter((id) => storedIds.has(id));
  const filled = refillSlots(stored, visible, arranged) ?? [...stored];
  // Rows dragged for the very first time join the order beside the row they
  // were dropped after.
  return weaveMissing(filled, nextVisible);
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = browserStorage.readRaw("local", key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    browserStorage.writeRaw("local", key, JSON.stringify(value));
  } catch {
    // A full or disabled store costs the preference, never the sidebar.
  }
}

export function readSessionOrder(): string[] {
  const stored = readJson<unknown>(SESSION_ORDER_STORAGE_KEY, []);
  return Array.isArray(stored) ? stored.filter(isString) : [];
}

export function writeSessionOrder(order: readonly string[]) {
  writeJson(SESSION_ORDER_STORAGE_KEY, order);
}

/** Headings the learner folded shut. Ids are a chat/course/topic/collection
 *  id, which never collide, so one list covers every kind of heading. */
export function readCollapsedGroups(): string[] {
  const stored = readJson<unknown>(COLLAPSED_GROUPS_STORAGE_KEY, []);
  return Array.isArray(stored) ? stored.filter(isString) : [];
}

export function writeCollapsedGroups(ids: readonly string[]) {
  writeJson(COLLAPSED_GROUPS_STORAGE_KEY, ids);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
