"use client";

import { useEffect, useRef } from "react";

import { guardLeaving } from "@/lib/leave-guard";
import { stripBasePath } from "@/lib/workspace-scope";

/**
 * While `dirty`, leaving this page asks first. `within` is where the edits stay
 * alive ("/settings"); `ask` asks in the page's own words. Where going back may
 * stay within, `leavesOnBack` tells, asked anew on each page (`at`).
 */
export function useLeaveGuard(dirty: boolean, { ask, within, at, leavesOnBack }: { ask?: () => Promise<boolean>; within?: string; at?: string; leavesOnBack?: () => boolean } = {}): void {
  const latest = useRef({ ask, leavesOnBack });
  useEffect(() => {
    latest.current = { ask, leavesOnBack };
  });
  const own = Boolean(ask);
  useEffect(() => {
    if (!dirty) return;
    return guardLeaving({
      keeps: (pathname) => {
        const path = stripBasePath(pathname);
        return Boolean(within) && (path === within || path.startsWith(`${within}/`));
      },
      ask: own ? () => latest.current.ask!() : undefined,
    }, { back: latest.current.leavesOnBack?.() ?? true });
  }, [at, dirty, own, within]);
}
