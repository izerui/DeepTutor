import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Prototype courses.html, "Learning": three columns — the courses one joined,
// the lessons of the chosen course in its author's order, and the chosen
// lesson. It opens on the first course and its first unfinished lesson.
const { tasks, search, t } = vi.hoisted(() => ({
  tasks: {
    listAssignedTasks: vi.fn(),
    listAssignedCourses: vi.fn(),
    getAssignedTask: vi.fn(),
    listMyCourses: vi.fn(),
  },
  search: { value: "" },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
const leave = vi.hoisted(() => vi.fn());
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, enabled: true, loading: false }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/tasks",
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock("@/lib/tasks-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/tasks-api")>("@/lib/tasks-api")),
  ...tasks,
}));
vi.mock("@/lib/catalog-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/catalog-api")>("@/lib/catalog-api")),
  listFinishedUnreviewed: vi.fn(() => Promise.resolve([])),
  leaveItem: leave,
}));
vi.mock("@/components/catalog/Announcements", () => ({ AnnouncementsPanel: () => null }));

import TasksHub from "@/components/tasks/TasksHub";
import type { AssignedCourse, AssignedTask } from "@/lib/tasks-api";

const lesson = (key: string, title: string, state: AssignedTask["state"] = "open"): AssignedTask => ({
  key, task_id: key, kind: "note", title, description: "", target_id: "", target_title: "",
  settings: {}, state, completed_at: state === "completed" ? 1 : null, provenance: { kind: "shared", name: "tina" },
});
const course = (id: string, title: string, lessons: AssignedTask[]): AssignedCourse => ({
  id, title, description: "", provenance: { kind: "shared", name: "tina" }, published_at: 1, tasks: lessons,
});

beforeEach(() => {
  for (const mock of Object.values(tasks)) mock.mockReset();
  search.value = "tab=joined";
  const optics = [lesson("a1", "Light rays", "completed"), lesson("a2", "Lenses"), lesson("a3", "Mirrors")];
  const waves = [lesson("b1", "Sound")];
  tasks.listAssignedTasks.mockResolvedValue([...optics, ...waves]);
  tasks.listAssignedCourses.mockResolvedValue([course("c1", "Optics", optics), course("c2", "Waves", waves)]);
});

it("opens on the first course and its first unfinished lesson", async () => {
  render(<TasksHub />);
  const nav = await screen.findByRole("navigation", { name: "Joined courses" });
  expect(within(nav).getByRole("button", { name: /Optics/ }).getAttribute("aria-current")).toBe("true");
  const lessons = await screen.findByRole("list", { name: "Lessons" });
  expect(within(lessons).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
    expect.stringContaining("Light rays"), expect.stringContaining("Lenses"), expect.stringContaining("Mirrors"),
  ]);
  const detail = await screen.findByTestId("learner-lesson-detail");
  expect(within(detail).getByRole("heading", { name: "Lenses" })).toBeTruthy();
});

it("switches the lessons and the lesson with the chosen course", async () => {
  render(<TasksHub />);
  const nav = await screen.findByRole("navigation", { name: "Joined courses" });
  fireEvent.click(within(nav).getByRole("button", { name: /Waves/ }));
  const lessons = await screen.findByRole("list", { name: "Lessons" });
  await waitFor(() => expect(within(lessons).getAllByRole("listitem").map((li) => li.textContent)).toEqual([expect.stringContaining("Sound")]));
  const detail = await screen.findByTestId("learner-lesson-detail");
  await waitFor(() => expect(within(detail).getByRole("heading", { name: "Sound" })).toBeTruthy());
});

// Prototype courses.html: "退出课程" sits in the chosen course's header; one's
// records stay, and the course leaves the list.
it("leaves the chosen course from its header after confirming", async () => {
  leave.mockReset().mockResolvedValue({ ok: true });
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<TasksHub />);
  await screen.findByRole("navigation", { name: "Joined courses" });
  tasks.listAssignedCourses.mockResolvedValue([course("c2", "Waves", [lesson("b1", "Sound")])]);
  fireEvent.click(await screen.findByRole("button", { name: "Leave course" }));
  expect(confirm).toHaveBeenCalled();
  await waitFor(() => expect(leave).toHaveBeenCalledWith("course", "c1"));
  const nav = await screen.findByRole("navigation", { name: "Joined courses" });
  await waitFor(() => expect(within(nav).queryByRole("button", { name: /Optics/ })).toBeNull());
  confirm.mockRestore();
});
