"use client";

import { useCallback, useSyncExternalStore } from "react";

import { browserStorage } from "@/shared/storage";

/**
 * "The document follows the explanation" — one preference, two switches.
 *
 * The reader owns the behaviour (it listens for `reader_goto` and for the
 * first citation of a finished answer), but the switch a learner reaches for
 * sits under the companion's composer, beside the question that will move
 * the page. Both read and write the same stored value and hear each other
 * through a window event, so flipping one flips the other.
 */
const AUTO_JUMP_KEY = "dt.reader.autoJump";
const FOLLOW_EVENT = "dt:reader-follow";

function readFollow(): boolean {
  try {
    const stored = browserStorage.readRaw("local", AUTO_JUMP_KEY);
    return stored === null ? true : stored === "1";
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(FOLLOW_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(FOLLOW_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useReaderFollow(): [boolean, (next?: boolean) => void] {
  // The server has no storage; it renders "on", the default.
  const follow = useSyncExternalStore(subscribe, readFollow, () => true);

  const update = useCallback((next?: boolean) => {
    const value = typeof next === "boolean" ? next : !readFollow();
    try {
      browserStorage.writeRaw("local", AUTO_JUMP_KEY, value ? "1" : "0");
    } catch {
      // Non-fatal: the switch still works for this page.
    }
    window.dispatchEvent(new CustomEvent(FOLLOW_EVENT, { detail: value }));
  }, []);

  return [follow, update];
}
