"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const CHANGED = "deeptutor:address";
/** Where one is in a list. Any other condition changing starts the list from the top again. */
const PLACE = new Set(["page", "sort"]);

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(CHANGED, notify);
  };
}

/**
 * A list's conditions, kept in the address so a reload, a shared link and the
 * back button all restore them. Only the keys given are touched. Choosing
 * something is one step back; typing in the search box is not.
 */
export function useAddressState<Key extends string>(keys: readonly Key[]) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const list = keys.join("|");
  const values = useMemo(() => {
    const params = new URLSearchParams(search);
    return Object.fromEntries(list.split("|").map((key) => [key, params.get(key) ?? ""])) as Record<Key, string>;
  }, [list, search]);
  const set = useCallback((next: Partial<Record<Key, string>>, options?: { replace?: boolean }) => {
    const url = new URL(window.location.href);
    const entries = Object.entries(next) as [string, string | undefined][];
    for (const [key, value] of entries) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href === window.location.href) return;
    if (!("page" in next) && entries.some(([key]) => !PLACE.has(key))) url.searchParams.delete("page");
    window.history[options?.replace ? "replaceState" : "pushState"](window.history.state, "", url);
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  return [values, set] as const;
}
