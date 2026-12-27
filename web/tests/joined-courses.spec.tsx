import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Courses one joined (prototype learning.html 「课程」, study.html#course): a table with
// the chosen course beside it; `?course=` / `?task=` open the course itself, lesson by lesson.
const h = vi.hoisted(() => ({
  tasks: { listAssignedTasks: vi.fn(), listAssignedCourses: vi.fn(), getAssignedTask: vi.fn(), markTaskDone: vi.fn() },
  search: { value: "" },
  router: { replace: vi.fn(), push: vi.fn() },
  finished: vi.fn(),
  leave: vi.fn(),
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, enabled: true, loading: false }) }));
vi.mock("next/navigation", () => ({ useRouter: () => h.router, usePathname: () => "/tasks", useSearchParams: () => new URLSearchParams(h.search.value) }));
vi.mock("@/lib/tasks-api", async () => ({ ...(await vi.importActual<typeof import("@/lib/tasks-api")>("@/lib/tasks-api")), ...h.tasks }));
vi.mock("@/lib/catalog-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/catalog-api")>("@/lib/catalog-api")), listFinishedUnreviewed: h.finished, leaveItem: h.leave,
}));
vi.mock("@/components/catalog/Announcements", () => ({ AnnouncementsPanel: () => null }));
vi.mock("@/components/mine/MadeHub", () => ({ default: () => <p>made</p> }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

import TasksHub from "@/components/tasks/TasksHub";
import type { AssignedCourse, AssignedTask } from "@/lib/tasks-api";

const lesson = (key: string, title: string, state: AssignedTask["state"] = "open"): AssignedTask => ({
  key, task_id: key, kind: "note", title, description: "", target_id: "", target_title: "",
  settings: {}, state, completed_at: state === "completed" ? 1 : null, provenance: { kind: "shared", name: "tina" },
});
const course = (id: string, title: string, lessons: AssignedTask[], over: Partial<AssignedCourse> = {}): AssignedCourse => ({
  id, title, description: "", provenance: { kind: "shared", name: "tina" }, published_at: 1, tasks: lessons, ...over,
});
const optics = [lesson("a1", "Light rays", "completed"), lesson("a2", "Lenses"), lesson("a3", "Mirrors")];
const waves = [lesson("b1", "Sound")];

beforeEach(() => {
  for (const mock of Object.values(h.tasks)) mock.mockReset();
  h.router.replace.mockReset();
  h.router.push.mockReset();
  h.finished.mockReset().mockResolvedValue([]);
  h.search.value = "";
  window.history.replaceState(null, "", "/tasks");
  h.tasks.listAssignedTasks.mockResolvedValue([...optics, ...waves]);
  h.tasks.listAssignedCourses.mockResolvedValue([course("c1", "Optics", optics), course("c2", "Waves", waves)]);
});

it("lists the courses with how far one is; the first one's lessons are beside it in their author's order", async () => {
  render(<TasksHub />);
  const rows = await screen.findAllByTestId("learner-course");
  expect(rows.map((row) => row.textContent)).toEqual([expect.stringContaining("Optics"), expect.stringContaining("Waves")]);
  expect(rows[0].textContent).toContain("1 / 3 done");
  expect(rows[0].textContent).toContain("Lenses");
  const detail = screen.getByTestId("learner-course-detail");
  expect(within(screen.getByRole("list", { name: "Lessons" })).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    expect.stringContaining("Light rays"), expect.stringContaining("Lenses"), expect.stringContaining("Mirrors"),
  ]);
  // Straight back to the first unfinished lesson.
  expect(within(detail).getByRole("link", { name: "Continue learning" }).getAttribute("href")).toBe("/tasks?course=c1&task=a2");
  fireEvent.click(rows[1]);
  expect(within(screen.getByTestId("learner-course-detail")).getByRole("heading", { level: 2, name: "Waves" })).toBeTruthy();
  await act(async () => {});
});

it("lists a lesson that no course holds by itself", async () => {
  h.tasks.listAssignedTasks.mockResolvedValue([...optics, lesson("z1", "Handed over")]);
  h.tasks.listAssignedCourses.mockResolvedValue([course("c1", "Optics", optics)]);
  render(<TasksHub />);
  expect((await screen.findAllByTestId("learner-course")).map((row) => row.textContent)).toEqual([expect.stringContaining("Optics"), expect.stringContaining("Handed over")]);
  await act(async () => {});
});

it("opens a course on its first unfinished lesson, and moves to another on the way", async () => {
  h.search.value = "course=c1";
  render(<TasksHub />);
  expect(await screen.findByRole("heading", { level: 1, name: "Lesson 2: Lenses" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Next lesson: Mirrors" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Mirrors" }));
  expect(h.router.push).toHaveBeenCalledWith("/tasks?course=c1&task=a3", { scroll: false });
  await act(async () => {});
});

it("opens ?task= of a joined lesson inside its course", async () => {
  h.search.value = "tab=joined&task=a3";
  render(<TasksHub />);
  expect(await screen.findByRole("heading", { level: 1, name: "Lesson 3: Mirrors" })).toBeTruthy();
  await act(async () => {});
});

it("says so when a link names a lesson that is gone", async () => {
  h.search.value = "tab=joined&task=nope";
  h.tasks.getAssignedTask.mockRejectedValue(new Error("404"));
  render(<TasksHub />);
  expect((await screen.findByRole("alert")).textContent).toBe("This lesson is no longer available.");
  await act(async () => {});
});

it("recounts what is done once a lesson is finished", async () => {
  h.search.value = "course=c1";
  h.tasks.markTaskDone.mockResolvedValue({ ...optics[1], state: "completed", completed_at: 2 });
  render(<TasksHub />);
  const done = [optics[0], { ...optics[1], state: "completed" as const }, optics[2]];
  const button = await screen.findByRole("button", { name: "Mark as done" });
  h.tasks.listAssignedCourses.mockResolvedValue([course("c1", "Optics", done)]);
  fireEvent.click(button);
  expect(await screen.findByText("2 / 3 done")).toBeTruthy();
  await act(async () => {});
});

it("leaves a course after confirming; its row goes", async () => {
  h.leave.mockReset().mockResolvedValue({ ok: true });
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<TasksHub />);
  const button = await screen.findByRole("button", { name: "Leave course" });
  h.tasks.listAssignedCourses.mockResolvedValue([course("c2", "Waves", waves)]);
  h.tasks.listAssignedTasks.mockResolvedValue(waves);
  fireEvent.click(button);
  await waitFor(() => expect(h.leave).toHaveBeenCalledWith("course", "c1"));
  expect(confirm).toHaveBeenCalled();
  await waitFor(() => expect(screen.getAllByTestId("learner-course")).toHaveLength(1));
  confirm.mockRestore();
  await act(async () => {});
});

it("keeps a taken-down course, marked, with its records and no way in; an unlisted one is still studied", async () => {
  h.tasks.listAssignedCourses.mockResolvedValue([course("c1", "Optics", optics, { unavailable: "taken_down" }), course("c2", "Waves", waves, { unlisted: true })]);
  h.finished.mockResolvedValue([{ kind: "course", id: "c2" }]);
  render(<TasksHub />);
  const rows = await screen.findAllByTestId("learner-course");
  expect(within(rows[0]).getByTestId("withdrawn-badge").textContent).toBe("Taken down");
  expect(within(rows[1]).getByTestId("withdrawn-badge").textContent).toBe("Taken out of the market by its author");
  const detail = screen.getByTestId("learner-course-detail");
  expect(within(detail).getByText("This course was taken down. Your learning records are kept.")).toBeTruthy();
  expect(within(detail).queryByRole("link", { name: "Continue learning" })).toBeNull();
  fireEvent.click(rows[1]);
  expect(screen.getByRole("link", { name: "Start learning" })).toBeTruthy();
  // Finished and not reviewed yet: it asks for a review (spec 2026-11-11 §2).
  expect(await screen.findByTestId("review-it")).toBeTruthy();
  await act(async () => {});
});

it("leads an empty list to the market, and says what failed", async () => {
  h.tasks.listAssignedCourses.mockResolvedValue([]);
  h.tasks.listAssignedTasks.mockResolvedValue([]);
  const view = render(<TasksHub />);
  expect(await screen.findByText("You have not joined a course yet")).toBeTruthy();
  expect(screen.getAllByRole("link", { name: "Find a course in the market" }).every((link) => link.getAttribute("href") === "/market?kind=course")).toBe(true);
  view.unmount();
  h.tasks.listAssignedCourses.mockRejectedValue(new Error("The server is resting."));
  render(<TasksHub />);
  expect((await screen.findByRole("alert")).textContent).toContain("The server is resting.");
  await act(async () => {});
});

it("sends links that mean one's own work on to What I made", async () => {
  h.search.value = "task=t_9";
  render(<TasksHub />);
  expect(h.router.replace).toHaveBeenCalledWith("/mine?task=t_9");
  await act(async () => {});
});
