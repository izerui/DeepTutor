/**
 * Long jobs — a book being written, a knowledge base being indexed, a page or
 * a lecture being imported — as one list for the bell in the header. The
 * server reads each feature's own record (`GET /api/jobs`); this keeps one
 * poller for the whole tab: every few seconds while something runs, rarely
 * otherwise, never in a background tab.
 */
import { apiFetch, apiUrl } from "./api";
import { bookRoute, READING_MATERIALS } from "./learning-routes";
import { knowledgeBaseRoute } from "./resource-routes";
import { browserStorage } from "@/shared/storage";

export interface Job {
  id: string;
  kind: "book" | "knowledge_base" | "material";
  target: string;
  title: string;
  /** "stopped": it says it is running, but nothing is working on it. */
  status: "running" | "done" | "failed" | "stopped";
  /** Null when the feature cannot tell how far it is. */
  percent: number | null;
  done: number;
  total: number;
  error: string;
  started_at: number;
  updated_at: number;
}

export interface JobsState {
  jobs: readonly Job[];
  /** Ended while this browser had not looked yet. */
  unseen: ReadonlySet<string>;
}

const BUSY_MS = 4_000;
const IDLE_MS = 60_000;
const SEEN_KEY = "deeptutor.jobs.seen";
const EMPTY: JobsState = { jobs: [], unseen: new Set() };

let state: JobsState = EMPTY;
let timer: number | null = null;
let started = false;
let asking = false;
/** Running at the last look: only what this tab saw running is announced when it ends. */
let running = new Set<string>();
const watchers = new Set<() => void>();
const endings = new Set<(job: Job) => void>();

export function jobHref(job: Job): string {
  if (job.kind === "book") return bookRoute(job.target);
  if (job.kind === "knowledge_base") return knowledgeBaseRoute(job.target);
  return READING_MATERIALS;
}

function seenIds(): string[] {
  try {
    const value: unknown = JSON.parse(browserStorage.readRaw("local", SEEN_KEY) || "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

function publish(jobs: readonly Job[], seen = new Set(seenIds())) {
  state = { jobs, unseen: new Set(jobs.filter((job) => job.status !== "running" && !seen.has(job.id)).map((job) => job.id)) };
  watchers.forEach((run) => run());
}

function schedule(delay: number) {
  if (timer) window.clearTimeout(timer);
  timer = watchers.size ? window.setTimeout(refreshJobs, delay) : null;
}

export async function refreshJobs(): Promise<void> {
  if (asking) return;
  if (document.visibilityState === "hidden") {
    schedule(IDLE_MS);
    return;
  }
  asking = true;
  try {
    const response = await apiFetch(apiUrl("/api/jobs"));
    if (!response.ok) throw new Error(String(response.status));
    const { jobs } = (await response.json()) as { jobs: Job[] };
    const before = running;
    running = new Set(jobs.filter((job) => job.status === "running").map((job) => job.id));
    publish(jobs);
    for (const job of jobs) {
      if (job.status !== "running" && before.has(job.id)) endings.forEach((run) => run(job));
    }
  } catch {
    // Offline or signed out: keep the last list and ask again later.
  } finally {
    asking = false;
    schedule(running.size ? BUSY_MS : IDLE_MS);
  }
}

/** Something long was just started: look now instead of within a minute. */
export function jobsChanged() {
  if (started) window.setTimeout(refreshJobs, 400);
}

export function markJobsSeen(ids: readonly string[]) {
  if (!ids.length) return;
  const seen = [...new Set([...seenIds(), ...ids])].slice(-200);
  try {
    browserStorage.writeRaw("local", SEEN_KEY, JSON.stringify(seen));
  } catch {
    /* Without storage the mark lasts until the next look. */
  }
  publish(state.jobs, new Set(seen));
}

export const jobsState = () => state;
export const noJobs = () => EMPTY;

export function watchJobs(run: () => void) {
  watchers.add(run);
  started = true;
  if (watchers.size === 1) {
    document.addEventListener("visibilitychange", onVisible);
    void refreshJobs();
  }
  return () => {
    watchers.delete(run);
    if (watchers.size) return;
    document.removeEventListener("visibilitychange", onVisible);
    if (timer) window.clearTimeout(timer);
    timer = null;
  };
}

function onVisible() {
  if (document.visibilityState === "visible") void refreshJobs();
}

/** Called once per job that ends while this tab is open. */
export function onJobEnd(run: (job: Job) => void) {
  endings.add(run);
  return () => {
    endings.delete(run);
  };
}
