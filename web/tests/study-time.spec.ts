import { afterEach, beforeEach, expect, it, vi } from "vitest";

const sent: { way: string; seconds: number; day: string }[] = [];
vi.mock("@/lib/api", () => ({
  apiUrl: (path: string) => path,
  apiFetch: vi.fn(async (_path: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return { ok: true };
  }),
}));

import { countStudyTime, localDay, studyWay } from "@/lib/study-time";

beforeEach(() => {
  sent.length = 0;
  vi.useFakeTimers();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("knows which pages are studying", () => {
  expect(studyWay("/learning/books/b1/pages/p1")).toBe("book");
  expect(studyWay("/learning/mastery/m1/sessions/s1")).toBe("path");
  expect(studyWay("/learning/reading/materials")).toBeNull();
  expect(studyWay("/learning/reading/ws1")).toBe("reading");
  expect(studyWay("/learning")).toBeNull();
  expect(studyWay("/settings")).toBeNull();
});

it("reports once a minute and the rest when leaving", () => {
  const stop = countStudyTime("book");
  vi.advanceTimersByTime(60_000);
  expect(sent).toEqual([{ way: "book", seconds: 60, day: localDay() }]);
  vi.advanceTimersByTime(20_000);
  stop();
  expect(sent[1].seconds).toBe(20);
});

it("stops when nobody is there, and when the window is not in front", () => {
  const stop = countStudyTime("chat");
  vi.advanceTimersByTime(10 * 60_000);
  const counted = sent.reduce((sum, item) => sum + item.seconds, 0);
  expect(counted).toBeLessThanOrEqual(185);
  window.dispatchEvent(new Event("keydown"));
  vi.mocked(document.hasFocus).mockReturnValue(false);
  vi.advanceTimersByTime(5 * 60_000);
  expect(sent.reduce((sum, item) => sum + item.seconds, 0)).toBe(counted);
  stop();
});
