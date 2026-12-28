"use client";

import { useEffect, useRef } from "react";

import { guardLeaving } from "@/lib/leave-guard";
import { stripBasePath } from "@/lib/workspace-scope";

/**
 * While `dirty`, leaving this page asks first. `within` is where the edits stay
 * alive ("/settings"); `ask` asks in the page's own words.
 */
export function useLeaveGuard(dirty: boolean, { ask, within }: { ask?: () => Promise<boolean>; within?: string } = {}): void {
  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });
  const own = Boolean(ask);
  useEffect(() => {
    if (!dirty) return;
    return guardLeaving({
      keeps: (pathname) => {
        const path = stripBasePath(pathname);
        return Boolean(within) && (path === within || path.startsWith(`${within}/`));
      },
      ask: own ? () => latest.current!() : undefined,
    });
  }, [dirty, own, within]);
}
