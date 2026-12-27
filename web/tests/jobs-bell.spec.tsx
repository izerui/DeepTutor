import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/start" }));
vi.mock("react-i18next", () => {
  const t = (key: string, values?: Record<string, unknown>) => key.replace(/{{(\w+)}}/g, (_, name) => String(values?.[name]));
  return { useTranslation: () => ({ t, i18n: { language: "en" } }) };
});
const answers: { jobs: unknown[] } = { jobs: [] };
vi.mock("@/lib/api", () => ({
  apiUrl: (path: string) => path,
  apiFetch: vi.fn(async (path: string) => ({
    ok: true,
    json: async () => (path.startsWith("/api/jobs") ? { jobs: answers.jobs } : path.endsWith("/unread") ? { unread: 0 } : { notifications: [], unread: 0 }),
  })),
}));

import { NotificationBell } from "@/components/notifications/NotificationBell";
import { refreshJobs } from "@/lib/jobs";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

const job = (over: object) => ({ id: "book:b1:1", kind: "book", target: "b1", title: "Limits", status: "running", percent: 40, done: 4, total: 10, error: "", started_at: 1, updated_at: 2, ...over });

beforeEach(() => {
  window.localStorage.clear();
  push.mockClear();
});
afterEach(() => vi.restoreAllMocks());

it("shows work in progress, announces its end once, and opens it", async () => {
  const toasts: Notification[] = [];
  const stop = subscribeNotifications((toast) => toasts.push(toast));
  answers.jobs = [job({})];
  render(<NotificationBell placement="below" />);
  await act(refreshJobs);
  const bell = await screen.findByRole("button", { name: /1 jobs running/ });
  fireEvent.click(bell);
  expect((await screen.findByRole("progressbar")).getAttribute("aria-valuenow")).toBe("40");
  expect(screen.getByText("4 of 10 pages written")).toBeTruthy();

  answers.jobs = [job({ status: "done", percent: null })];
  await act(refreshJobs);
  await act(refreshJobs);
  expect(toasts.map((toast) => toast.message)).toEqual(["The book “Limits” is written"]);
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.getByRole("button", { name: "Notifications (1 unread)" })).toBeTruthy();

  fireEvent.click(screen.getByText("The book “Limits” is written"));
  expect(push).toHaveBeenCalledWith("/learning/books/b1");
  expect(screen.getByRole("button", { name: "Notifications" })).toBeTruthy();
  stop();
});

it("does not announce what had already ended before the page opened", async () => {
  const toasts: Notification[] = [];
  const stop = subscribeNotifications((toast) => toasts.push(toast));
  answers.jobs = [job({ id: "book:b2:1", status: "failed" })];
  render(<NotificationBell />);
  await act(refreshJobs);
  expect(toasts).toEqual([]);
  stop();
});
