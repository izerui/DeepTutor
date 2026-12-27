import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const { api, notes, t } = vi.hoisted(() => ({
  api: { markTaskDone: vi.fn(), undoTaskDone: vi.fn(), getHome: vi.fn(), getAssignedTask: vi.fn(), listAssignedTasks: vi.fn() },
  notes: { listNotifications: vi.fn(), unreadNotifications: vi.fn(), markNotificationsRead: vi.fn() },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/lib/tasks-api", () => api);
vi.mock("@/lib/practice-api", () => ({
  getPracticeSummary: () => Promise.resolve({ due: 2, open_mistakes: 1 }),
  getPracticeAnalytics: () => Promise.resolve({ totals: { questions: 0, mistakes: 0, reviews: 0 }, daily: [] }),
}));
vi.mock("@/lib/workbench-api", () => ({
  getMyAiUsage: vi.fn(() => Promise.resolve(null)),
  getWorkbench: vi.fn(() => Promise.resolve({ role: "learner", sent: [] })),
}));
vi.mock("@/components/catalog/MyListings", () => ({ MyListings: () => null }));
vi.mock("@/lib/notifications-api", () => notes);
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, loading: false }) }));
vi.mock("next/navigation", () => ({ usePathname: () => '/', useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

import LearnerHome from "@/components/home/LearnerHome";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { LearnerLessonDetail } from "@/components/tasks/LearnerLessonDetail";
import type { AssignedTask } from "@/lib/tasks-api";

const note: AssignedTask = {
  key: "task_1", task_id: "task_1", kind: "note", title: "Essay", description: "Write about waves.",
  target_id: "", target_title: "", settings: {}, state: "open",
  completed_at: null, provenance: { kind: "shared", name: "tina" },
};

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
  Object.values(notes).forEach((fn) => fn.mockReset());
});

it("marks a note done in place and offers no hand-in form", async () => {
  api.markTaskDone.mockResolvedValue({ ...note, state: "completed", completed_at: 1 });
  const changed = vi.fn();
  render(<LearnerLessonDetail task={note} onChanged={changed} />);
  expect(screen.getByText("Published by tina")).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: "Hand in" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  await waitFor(() => expect(api.markTaskDone).toHaveBeenCalledWith("task_1"));
  expect(changed.mock.calls[0][0].state).toBe("completed");
});

it("words notifications and marks them all read", async () => {
  notes.unreadNotifications.mockResolvedValue(2);
  notes.listNotifications.mockResolvedValue({ unread: 2, notifications: [
    { id: "n1", kind: "task_published", params: { teacher: "tina", title: "Essay" }, link: "/start?task=task_1", count: 1, created_at: 1, read: false },
    { id: "n3", kind: "task_published", params: { teacher: "tina", title: "Lab", course: "Waves" }, link: "/start?task=task_2", count: 1, created_at: 3, read: false },
    { id: "n2", kind: "content_announcement", params: { teacher: "tina", title: "Waves" }, link: "/tasks?course=crs_1", count: 1, created_at: 2, read: false },
  ] });
  notes.markNotificationsRead.mockResolvedValue(0);
  render(<NotificationBell />);
  const bell = await screen.findByRole("button", { name: "Notifications (2 unread)" });
  fireEvent.click(bell);
  // Spec 2026-11-06: author-neutral; the stored param is still called ``teacher``.
  expect(await screen.findByText(/tina added the lesson “Essay”/)).toBeTruthy();
  expect(screen.getByText(/tina added a lesson to “Waves”/)).toBeTruthy();
  expect(screen.getByText(/tina posted an announcement in “Waves”/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
  await waitFor(() => expect(notes.markNotificationsRead).toHaveBeenCalledWith());
});

it("keeps what authors assigned apart from the learner's own learning", async () => {
  api.getHome.mockResolvedValue({
    assigned: [note], history_count: 0,
    market: [{ kind: "book", id: "b1", title: "School handbook", author: "", author_role: "admin" }],
    mine: [{ path_id: "topic_1", name: "My algebra", mastered: 2, total: 5, updated_at: 1 }],
  });
  render(<LearnerHome />);
  // "Today" leads with due reviews and wrong answers, then the open lesson from a joined course.
  const today = within(await screen.findByTestId("home-today"));
  expect(await today.findByRole("link", { name: /2 reviews due/ })).toBeTruthy();
  expect(today.getByRole("link", { name: /1 questions still wrong/ }).getAttribute("href")).toContain("tab=mistakes");
  const titles = today.getAllByRole("listitem").map((row) => row.textContent ?? "");
  expect(titles.findIndex((text) => text.includes("Essay"))).toBeGreaterThan(titles.findIndex((text) => text.includes("reviews due")));
  // A lesson opens in place, under the courses it came from, apart from one's own learning.
  fireEvent.click(today.getByRole("button", { name: /Essay/ }));
  expect(await screen.findByRole("heading", { name: "Essay" })).toBeTruthy();
  expect(screen.queryByTestId("home-joined")).toBeNull();
  expect(screen.getByRole("heading", { name: "New in the learning market" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /School handbook/ }).getAttribute("href")).toBe("/market/item?kind=book&id=b1");
});

// Prototype courses.html (user decision 2026-12-16): any lesson can be marked
// done by the learner, and what they marked themselves can be undone.
const practice: AssignedTask = { ...note, key: "task_2", task_id: "task_2", kind: "practice_set", title: "Drill", target_id: "set_1", target_title: "Drill set" };

it("marks a lesson of any kind done", async () => {
  api.markTaskDone.mockResolvedValue({ ...practice, state: "completed", completed_at: 1, self_reported: true });
  const changed = vi.fn();
  render(<LearnerLessonDetail task={practice} onChanged={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  await waitFor(() => expect(api.markTaskDone).toHaveBeenCalledWith("task_2"));
});

it("undoes a done the learner marked, not one the lesson reached itself", async () => {
  api.undoTaskDone.mockResolvedValue({ ...practice, state: "open" });
  const changed = vi.fn();
  const { rerender } = render(<LearnerLessonDetail task={{ ...practice, state: "completed", completed_at: 1, self_reported: true }} onChanged={changed} />);
  expect(screen.queryByRole("button", { name: "Mark as done" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Undo done" }));
  await waitFor(() => expect(api.undoTaskDone).toHaveBeenCalledWith("task_2"));
  expect(changed.mock.calls[0][0].state).toBe("open");
  rerender(<LearnerLessonDetail task={{ ...practice, state: "completed", completed_at: 1, self_reported: false }} onChanged={changed} />);
  expect(screen.queryByRole("button", { name: "Undo done" })).toBeNull();
});
