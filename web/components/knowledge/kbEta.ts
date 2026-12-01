"use client";

import { useEffect, useState } from "react";
import { resolveProgressPercent, type ProgressInfo } from "@/lib/knowledge-helpers";

/** Below this much elapsed time or progress the rate is too noisy to quote. */
const MIN_ELAPSED_MS = 15_000;
const MIN_PERCENT = 3;
/** Anything past a day is not a useful estimate. */
const MAX_REMAINING_MS = 24 * 60 * 60 * 1000;

/**
 * Minutes left for a running index, extrapolated linearly from the task's
 * start time (``progress.started_at``) and the percent done. Null when the
 * server reported no start time, or too little has happened to judge.
 */
export function estimateRemainingMinutes(
  progress: ProgressInfo | undefined,
  nowMs: number,
): number | null {
  if (!progress?.started_at) return null;
  const percent = resolveProgressPercent(progress);
  if (!(percent >= MIN_PERCENT) || percent >= 100) return null;
  const started = Date.parse(progress.started_at);
  if (Number.isNaN(started)) return null;
  const elapsed = nowMs - started;
  if (elapsed < MIN_ELAPSED_MS) return null;
  const remaining = (elapsed * (100 - percent)) / percent;
  if (!Number.isFinite(remaining) || remaining > MAX_REMAINING_MS) return null;
  return Math.max(1, Math.ceil(remaining / 60_000));
}

/** The estimate, re-evaluated every 30 s while a task is running. */
export function useRemainingMinutes(
  progress: ProgressInfo | undefined,
  live: boolean,
): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const tick = () => setNow(Date.now());
    // Refresh at once too: the clock may be stale from before the task began.
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [live]);
  return live ? estimateRemainingMinutes(progress, now) : null;
}
