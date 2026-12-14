import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const { api, notes, t } = vi.hoisted(() => ({
  api: { markTaskDone: vi.fn(), getHome: vi.fn(), getAssignedTask: vi.fn(), listAssignedTasks: vi.fn() },
  notes: { listNotifications: vi.fn(), unreadNotifications: vi.fn(), markNotificationsRead: vi.fn() },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t }) }));
vi.mock("@/lib/tasks-api", () => api);
vi.mock("@/lib/practice-api", () => ({
  getPracticeSummary: () => Promise.resolve({ due: 2, open_mistakes: 1 }),
}));
vi.mock("@/lib/workbench-api", () => ({
  getMyAiUsage: vi.fn(() => Promise.resolve(null)),
  getWorkbench: vi.fn(() => Promise.resolve({ role: "learner", sent: [] })),
}));
vi.mock("@/components/catalog/MyListings", () => ({ MyListings: () => null }));
vi.mock("@/lib/notifications-api", () => notes);
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, loading: false }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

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
  expect(await screen.findByRole("heading", { name: "From my courses" })).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "From my courses" })).getByText("Essay")).toBeTruthy();
  // "What to do today" leads with due reviews and wrong answers, then the open lesson and the path.
  const today = within(screen.getByTestId("home-today"));
  expect(await today.findByRole("button", { name: /reviews due/, pressed: true })).toBeTruthy();
  // The title counts the day's items and marks the count, as the prototype's "今天该做的 5 件事".
  const items = today.getAllByRole("listitem").length;
  const title = today.getByRole("heading", { level: 2 });
  expect(title.textContent).toBe(`Today's ${items} things to do`);
  expect(title.querySelector(".dt-mark")?.textContent).toBe(`${items} things to do`);
  fireEvent.click(today.getByRole("button", { name: /Essay/ }));
  expect(today.getByRole("heading", { name: "Essay" })).toBeTruthy();
  expect(today.getByRole("link", { name: "Continue learning" }).getAttribute("href")).toBe("#home-assigned");
  expect(today.getByText("My algebra")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "New in the learning market" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /School handbook/ }).getAttribute("href")).toBe("/market/item?kind=book&id=b1");
  expect(screen.getByRole("heading", { name: "What I am learning" })).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "What I am learning" })).getByText("My algebra")).toBeTruthy();
});
