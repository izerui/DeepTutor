/**
 * The study clock. While a study page is in front of the learner and in use,
 * a stretch is reported once a minute; the server adds them up per day
 * (`/api/study-time`). Only the learner sees the result.
 *
 * In use means: the tab is visible and focused, and something was touched
 * lately — or a video or audio is playing. An open tab nobody looks at does
 * not count.
 */
import { apiFetch, apiUrl } from "./api";

export type StudyWay = "course" | "path" | "book" | "reading" | "practice" | "chat" | "writing";

export interface StudyDay {
  /** YYYY-MM-DD, the learner's own calendar. */
  date: string;
  seconds: number;
  ways: Partial<Record<StudyWay, number>>;
}

export interface StudyTime {
  days: StudyDay[];
  streak: number;
  longest_streak: number;
}

const TICK = 5;
const REPORT = 60;
/** Reading a page takes a while without touching anything. */
const QUIET_MS = 3 * 60_000;

const ROUTES: readonly [RegExp, StudyWay][] = [
  [/^\/learning\/books\/[^/]+/, "book"],
  [/^\/learning\/mastery\/[^/]+/, "path"],
  [/^\/learning\/practice/, "practice"],
  [/^\/practice-sets\/[^/]+/, "practice"],
  [/^\/learning\/reading\/(?!materials|folders)[^/]+/, "reading"],
  [/^\/learning\/watching\/[^/]+/, "reading"],
  [/^\/tasks/, "course"],
  [/^\/chat/, "chat"],
  [/^\/partners\/(?!new|groups\/new)[^/]+/, "chat"],
  [/^\/co-writer\/[^/]+/, "writing"],
];

export function studyWay(pathname: string): StudyWay | null {
  return ROUTES.find(([route]) => route.test(pathname))?.[1] ?? null;
}

export function localDay(date = new Date()): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export async function getStudyTime(days: number): Promise<StudyTime> {
  const response = await apiFetch(apiUrl(`/api/study-time?today=${localDay()}&days=${days}`));
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as StudyTime;
}

/** Starts counting for one page; the returned function stops and reports what is left. */
export function countStudyTime(way: StudyWay): () => void {
  let seconds = 0;
  let touched = Date.now();
  const touch = () => {
    touched = Date.now();
  };
  const report = () => {
    if (!seconds) return;
    const body = JSON.stringify({ day: localDay(), way, seconds });
    seconds = 0;
    // Outlives the page; a lost minute is not worth an error.
    void apiFetch(apiUrl("/api/study-time"), { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  };
  const playing = () => [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((media) => !media.paused);
  const timer = window.setInterval(() => {
    if (document.visibilityState !== "visible" || !document.hasFocus()) return;
    if (Date.now() - touched > QUIET_MS && !playing()) return;
    seconds += TICK;
    if (seconds >= REPORT) report();
  }, TICK * 1000);
  const events = ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"] as const;
  events.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }));
  window.addEventListener("pagehide", report);
  return () => {
    window.clearInterval(timer);
    events.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
    window.removeEventListener("pagehide", report);
    report();
  };
}
