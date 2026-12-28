import i18n from "i18next";

import { notify, type Notification } from "@/lib/notifications";

/**
 * Doing the same thing to several items, one after another, with each one's
 * outcome in view. BatchHost (root layout) shows the list; one failure neither
 * stops the rest nor gets lost among them, and only what is not done is tried
 * again. A single item just runs.
 *
 * What is said afterwards is said here, from the outcome: a caller gives the
 * words for what was done and cannot announce more than that.
 */
export interface BatchItem {
  key: string;
  label: string;
}

export interface BatchRequest {
  /** What is being done: "Deleting 6 materials". */
  title: string;
  items: readonly BatchItem[];
  work: (key: string) => Promise<unknown>;
  /** What was done, for that many of them: "6 deleted". */
  said: (count: number) => string;
  /** One shortcut offered with it, about those that were done. */
  action?: (done: string[]) => Notification["action"];
}

export interface BatchOutcome {
  done: string[];
  failed: string[];
  /** Not begun: it was stopped before. */
  left: string[];
  /** Everything was done; only then is there nothing left to keep ticked. */
  complete: boolean;
}

export function outcomeOf(done: string[], failed: string[], left: string[] = []): BatchOutcome {
  return { done, failed, left, complete: !failed.length && !left.length };
}

type Host = (request: BatchRequest) => Promise<BatchOutcome>;
let host: Host | null = null;

export function setBatchHost(next: Host | null): void {
  host = next;
}

function announce({ said, action }: BatchRequest, { done, failed, left, complete }: BatchOutcome): void {
  notify(
    [
      done.length ? said(done.length) : "",
      failed.length ? i18n.t("{{count}} failed", { count: failed.length }) : "",
      left.length ? i18n.t("{{count}} not started", { count: left.length }) : "",
    ].filter(Boolean).join(" · "),
    { tone: complete ? "success" : failed.length ? "error" : "info", action: done.length ? action?.(done) : undefined },
  );
}

/** Resolves once everything was tried, or stopped, and the learner closed the list (at once when all went well). */
export async function runBatch(request: BatchRequest): Promise<BatchOutcome> {
  let outcome: BatchOutcome;
  if (host && request.items.length > 1) outcome = await host(request);
  else {
    const done: string[] = [];
    const failed: string[] = [];
    let error: unknown;
    for (const item of request.items) {
      try {
        await request.work(item.key);
        done.push(item.key);
      } catch (reason) {
        error = reason;
        failed.push(item.key);
      }
    }
    // Without the list, the caller has to say what went wrong.
    if (error && !done.length) throw error;
    outcome = outcomeOf(done, failed);
  }
  announce(request, outcome);
  return outcome;
}
