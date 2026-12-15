import { render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Prototype courses.html, "Created": one's courses on the left, the course
// being edited with its lessons in the middle, and its publishing state and
// actions in a column on the right.
const { tasks, t } = vi.hoisted(() => ({
  tasks: { listMyCourses: vi.fn(), listMyTasks: vi.fn(), getCourse: vi.fn() },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/lib/tasks-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/tasks-api")>("@/lib/tasks-api")),
  ...tasks,
}));
vi.mock("@/components/catalog/ListingPanel", () => ({ ListingPanel: () => <div data-testid="listing-panel" /> }));
vi.mock("@/components/catalog/Announcements", () => ({ AnnouncementsPanel: () => null }));

import { CourseAuthorView } from "@/components/tasks/Courses";

beforeEach(() => {
  for (const mock of Object.values(tasks)) mock.mockReset();
  tasks.listMyCourses.mockResolvedValue([{ id: "c1", title: "Optics", status: "draft", task_count: 1, updated_at: 1 }]);
  tasks.listMyTasks.mockResolvedValue([]);
  tasks.getCourse.mockResolvedValue({
    id: "c1", title: "Optics", description: "", status: "draft", created_at: 1, updated_at: 1, published_at: null,
    tasks: [{ id: "t1", kind: "note", title: "Lenses", status: "draft" }],
  });
});

it("keeps the lessons in the middle and the course's state and actions beside them", async () => {
  render(<CourseAuthorView isAdmin={false} initialCourse="c1" />);
  const editor = await screen.findByTestId("course-editor");
  const side = within(editor).getByRole("complementary", { name: "Publishing" });
  expect(within(side).getByRole("button", { name: "Publish" })).toBeTruthy();
  expect(within(side).getByRole("button", { name: "Delete" })).toBeTruthy();
  const lessons = within(editor).getByRole("list", { name: "Lessons in order" });
  expect(within(lessons).getByText("Lenses")).toBeTruthy();
  expect(within(side).queryByText("Lenses")).toBeNull();
});

it("switches between editing a published course and its learning report at the top", async () => {
  tasks.listMyCourses.mockResolvedValue([{ id: "c1", title: "Optics", status: "published", task_count: 1, updated_at: 1 }]);
  tasks.getCourse.mockResolvedValue({
    id: "c1", title: "Optics", description: "", status: "published", created_at: 1, updated_at: 1, published_at: 1,
    tasks: [{ id: "t1", kind: "note", title: "Lenses", status: "published" }],
  });
  render(<CourseAuthorView isAdmin={false} initialCourse="c1" />);
  const views = await screen.findByRole("navigation", { name: "Course views" });
  expect(within(views).getByRole("link", { name: "Course editing" }).getAttribute("aria-current")).toBe("page");
  expect(within(views).getByRole("link", { name: "Learning report" }).getAttribute("href")).toBe("/reports?kind=course&id=c1");
  const side = screen.getByRole("complementary", { name: "Publishing" });
  expect(within(side).queryByRole("link", { name: "Learning report" })).toBeNull();
});
