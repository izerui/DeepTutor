/**
 * Doing the same thing to several items, one after another, with each one's
 * outcome in view. BatchHost (root layout) shows the list; one failure neither
 * stops the rest nor gets lost among them, and only the failed ones are tried
 * again. A single item just runs.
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
}

export interface BatchOutcome {
  done: string[];
  failed: string[];
}

type Host = (request: BatchRequest) => Promise<BatchOutcome>;
let host: Host | null = null;

export function setBatchHost(next: Host | null): void {
  host = next;
}

/** Resolves once everything was tried and the learner closed the list (at once when nothing failed). */
export async function runBatch(request: BatchRequest): Promise<BatchOutcome> {
  if (host && request.items.length > 1) return host(request);
  const outcome: BatchOutcome = { done: [], failed: [] };
  let error: unknown;
  for (const item of request.items) {
    try {
      await request.work(item.key);
      outcome.done.push(item.key);
    } catch (reason) {
      error = reason;
      outcome.failed.push(item.key);
    }
  }
  // Without the list, the caller has to say what went wrong.
  if (error && !outcome.done.length) throw error;
  return outcome;
}
