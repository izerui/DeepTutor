"use client";

import { useEffect, useRef } from "react";

import { guardLeaving } from "@/lib/leave-guard";
import { stripBasePath } from "@/lib/workspace-scope";

/**
 * While `dirty`, leaving this page asks first. `within` is where the edits stay
 * alive ("/settings"); `ask` asks in the page's own words.
 */
export function useLeaveGuard(dirty: boolean, { ask, within, back = true }: { ask?: () => Promise<boolean>; within?: string; back?: boolean } = {}): void {
  const asker = useRef(ask);
  useEffect(() => {
    asker.current = ask;
  });
  const own = Boolean(ask);
  useEffect(() => {
    if (!dirty) return;
    return guardLeaving({
      keeps: (pathname) => {
        const path = stripBasePath(pathname);
        return Boolean(within) && (path === within || path.startsWith(`${within}/`));
      },
      ask: own ? () => asker.current!() : undefined,
    }, { back });
  }, [back, dirty, own, within]);
}
