"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Whether a media query matches now; `false` on the server and where there is no `matchMedia`. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((changed: () => void) => {
    const list = window.matchMedia?.(query);
    list?.addEventListener("change", changed);
    return () => list?.removeEventListener("change", changed);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false, () => false);
}
