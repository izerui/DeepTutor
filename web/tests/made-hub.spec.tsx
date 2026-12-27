import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// "What I made" (prototype mine.html) and a course in its workshop (editor.html).
const h = vi.hoisted(() => ({
  tasks: {
    listMyCourses: vi.fn(), listMyTasks: vi.fn(), getCourse: vi.fn(), getTask: vi.fn(), createCourse: vi.fn(), updateCourse: vi.fn(),
    addCourseTask: vi.fn(), publishCourse: vi.fn(), archiveCourse: vi.fn(), deleteCourse: vi.fn(), handOverCourse: vi.fn(),
  },
  listings: vi.fn(), sets: vi.fn(), paths: vi.fn(),
  auth: { isAdmin: false, enabled: true, loading: false },
  users: vi.fn(),
  search: { value: "" },
  router: { replace: vi.fn(), push: vi.fn() },
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => h.auth }));
vi.mock("next/navigation", () => ({ useRouter: () => h.router, usePathname: () => "/mine", useSearchParams: () => new URLSearchParams(h.search.value) }));
vi.mock("@/lib/tasks-api", async () => ({ ...(await vi.importActual<typeof import("@/lib/tasks-api")>("@/lib/tasks-api")), ...h.tasks }));
vi.mock("@/lib/catalog-api", async () => ({ ...(await vi.importActual<typeof import("@/lib/catalog-api")>("@/lib/catalog-api")), listMyListings: h.listings }));
vi.mock("@/lib/practice-sets-api", () => ({ listMySets: h.sets }));
vi.mock("@/lib/teaching-api", () => ({ listAuthorTemplates: h.paths }));
vi.mock("@/lib/book-api", () => ({ bookApi: { list: vi.fn(() => Promise.resolve({ books: [] })), getSpine: vi.fn() } }));
vi.mock("@/lib/admin-api", () => ({ listUsers: h.users }));
vi.mock("@/components/catalog/Announcements", () => ({ AnnouncementsPanel: () => <p>announcements</p> }));
vi.mock("@/components/catalog/ListingPanel", () => ({ ListingPanel: ({ kind, itemId }: { kind: string; itemId: string }) => <p>listing {kind} {itemId}</p> }));

import MadeHub from "@/components/mine/MadeHub";
import { subscribeNotifications, type Notification } from "@/lib/notifications";
import type { CourseDetail, MyTask, TaskSummary } from "@/lib/tasks-api";

const lesson = (over: Partial<TaskSummary> = {}): TaskSummary => ({
  id: "t1", kind: "note", title: "Limits", description: "", target_id: "", target_title: "", settings: {}, status: "draft",
  created_at: 1, updated_at: 1, published_at: null, course_id: "c1", course_title: "Calculus", ...over,
});
const own = (over: Partial<MyTask> = {}): MyTask => ({ ...lesson({ course_id: "", course_title: "" }), total: 0, completed: 0, target_available: true, ...over });
const calculus = (over: Partial<CourseDetail> = {}): CourseDetail => ({
  id: "c1", title: "Calculus", description: "Slow and careful", status: "draft", published_at: null,
  tasks: [lesson(), lesson({ id: "t2", title: "Derivatives" }), lesson({ id: "t3", title: "Integrals", target_archived: true })], ...over,
});
const entry = (over: object) => ({ kind: "course", id: "c1", title: "Calculus", status: "listed", learners: 4, recent_learners: 3, joins_by_day: [0, 1, 3], tags: [], summary: "", needs_classification: false, updated_at: 5, listed_at: 5, ...over });

beforeEach(() => {
  for (const mock of [...Object.values(h.tasks), h.listings, h.sets, h.paths, h.users, h.router.push, h.router.replace]) mock.mockReset();
  h.search.value = "";
  h.auth.isAdmin = false;
  window.history.replaceState(null, "", "/mine");
  h.tasks.listMyCourses.mockResolvedValue([{ id: "c1", title: "Calculus", status: "published", task_count: 3, updated_at: 9 }]);
  h.tasks.listMyTasks.mockResolvedValue([]);
  h.tasks.getCourse.mockResolvedValue(calculus());
  h.tasks.getTask.mockImplementation((id: string) => Promise.resolve({ ...lesson({ id, title: `Lesson ${id}`, ...(id === "t_loose" ? { course_id: "" } : {}) }), students: [] }));
  h.listings.mockResolvedValue([entry({})]);
  h.sets.mockResolvedValue([{ id: "s1", title: "Warm-up", status: "draft", description: "", updated_at: 8 }]);
  h.paths.mockResolvedValue([
    { id: "p1", title: "Series", is_owner: true, status: "published", current_revision: 1, draft_path_id: "d1", draft_workspace_id: "", updated_at: 7 },
    { id: "p2", title: "Someone else's", is_owner: false, status: "published", current_revision: 1, draft_path_id: "", draft_workspace_id: "", updated_at: 7 },
  ]);
});

it("lists everything one made once, with where it stands, newest first", async () => {
  h.listings.mockResolvedValue([entry({}), entry({ kind: "book", id: "b1", title: "A book", status: "pending", learners: 0, recent_learners: 0 })]);
  render(<MadeHub />);
  const rows = (await screen.findAllByTestId("made-row")).map((row) => row.textContent ?? "");
  expect(rows.map((row) => row.match(/Calculus|Warm-up|Series|A book|Someone/)?.[0])).toEqual(["Calculus", "Warm-up", "Series", "A book"]);
  expect(rows[0]).toContain("In the market");
  expect(rows[0]).toContain("+3");
  expect(rows[1]).toContain("Draft");
  expect(rows[3]).toContain("Waiting for review");
});

it("shows who joined, the report and the market form for what is out; a draft is published first", async () => {
  render(<MadeHub />);
  const detail = await screen.findByTestId("made-detail");
  expect(within(detail).getByRole("img", { name: "4 joined in the last 3 days" })).toBeTruthy();
  expect(within(detail).getByRole("link", { name: /Learning report/ }).getAttribute("href")).toBe("/reports?kind=course&id=c1");
  expect(within(detail).getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/mine?edit=c1");
  expect(within(detail).getByText("listing course c1")).toBeTruthy();
  fireEvent.click(screen.getAllByTestId("made-row")[1]);
  expect(within(screen.getByTestId("made-detail")).getByText("It is still a draft. Publish it first; then it can be listed.")).toBeTruthy();
  expect(screen.queryByText(/^listing/)).toBeNull();
});

it("keeps lessons no course holds in the list, and opens one in its editor", async () => {
  h.search.value = "task=t_loose";
  h.tasks.listMyTasks.mockResolvedValue([own({ id: "t_loose", title: "Stray note" })]);
  render(<MadeHub />);
  expect(await screen.findByDisplayValue("Lesson t_loose")).toBeTruthy();
  expect(screen.getByText("This lesson is in no course. Add it to a course; it is published with the course.")).toBeTruthy();
});

it("opens ?task= of a lesson in a course there, and one that is not one's own among what one joined", async () => {
  h.search.value = "task=t2";
  h.tasks.listMyTasks.mockResolvedValue([own({ id: "t2", course_id: "c1" })]);
  const view = render(<MadeHub />);
  await waitFor(() => expect(h.router.replace).toHaveBeenCalledWith("/mine?edit=c1&task=t2"));
  view.unmount();
  h.search.value = "task=theirs";
  render(<MadeHub />);
  await waitFor(() => expect(h.router.replace).toHaveBeenCalledWith("/tasks?tab=joined&task=theirs"));
});

it("creates a course from its title and goes on to its lessons", async () => {
  h.tasks.createCourse.mockResolvedValue({ id: "c9" });
  render(<MadeHub />);
  await screen.findAllByTestId("made-row");
  fireEvent.click(screen.getByRole("button", { name: "Create a course" }));
  const dialog = screen.getByRole("dialog", { name: "Create a course" });
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: " Optics " } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create and add lessons" }));
  await waitFor(() => expect(h.router.push).toHaveBeenCalledWith("/mine?edit=c9"));
  expect(h.tasks.createCourse).toHaveBeenCalledWith("Optics");
});

it("invites the first course when there is nothing yet", async () => {
  h.tasks.listMyCourses.mockResolvedValue([]);
  h.sets.mockResolvedValue([]);
  h.paths.mockResolvedValue([]);
  h.listings.mockResolvedValue([]);
  render(<MadeHub />);
  expect(await screen.findByText("You have not made anything yet")).toBeTruthy();
});

it("orders the lessons, marks one that asks for something archived, and takes one out with a way back", async () => {
  h.search.value = "edit=c1";
  h.tasks.updateCourse.mockImplementation((_id: string, fields: { task_ids: string[] }) => Promise.resolve(calculus({ tasks: fields.task_ids.map((id) => calculus().tasks.find((item) => item.id === id)!) })));
  const toasts: Notification[] = [];
  const stop = subscribeNotifications((toast) => toasts.push(toast));
  render(<MadeHub />);
  const rows = await screen.findAllByTestId("course-lesson");
  expect(within(rows[2]).getByTestId("lesson-target-archived")).toBeTruthy();
  expect(await screen.findByDisplayValue("Lesson t1")).toBeTruthy();
  expect((within(rows[0]).getByRole("button", { name: "Move up: Limits" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(within(rows[0]).getByRole("button", { name: "Move down: Limits" }));
  await waitFor(() => expect(h.tasks.updateCourse).toHaveBeenCalledWith("c1", { task_ids: ["t2", "t1", "t3"] }));
  await waitFor(() => expect(screen.getAllByTestId("course-lesson")[0].textContent).toContain("Derivatives"));
  fireEvent.click(screen.getByRole("button", { name: "Remove from course" }));
  await waitFor(() => expect(h.tasks.updateCourse).toHaveBeenLastCalledWith("c1", { task_ids: ["t2", "t3"] }));
  await waitFor(() => expect(toasts).toHaveLength(1));
  await act(async () => toasts[0].action?.run());
  await waitFor(() => expect(h.tasks.updateCourse).toHaveBeenLastCalledWith("c1", { task_ids: ["t2", "t1", "t3"] }));
  stop();
});

it("adds a lesson and opens it", async () => {
  h.search.value = "edit=c1";
  const added = calculus({ tasks: [...calculus().tasks, lesson({ id: "t4", title: "Series", kind: "book" })] });
  h.tasks.addCourseTask.mockResolvedValue(added);
  render(<MadeHub />);
  fireEvent.click(await screen.findByRole("button", { name: "Add a lesson" }));
  const form = screen.getByTestId("course-new-task");
  fireEvent.change(within(form).getByRole("combobox"), { target: { value: "book" } });
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "Series" } });
  fireEvent.click(within(form).getByRole("button", { name: "Add new lesson" }));
  await waitFor(() => expect(h.tasks.addCourseTask).toHaveBeenCalledWith("c1", "book", "Series"));
  expect(await screen.findByRole("heading", { name: "Lesson 4: Series" })).toBeTruthy();
});

it("offers the report, announcements and the market once published, and withdraws after confirming", async () => {
  h.search.value = "edit=c1";
  h.tasks.getCourse.mockResolvedValue(calculus({ status: "published" }));
  h.tasks.archiveCourse.mockResolvedValue({});
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<MadeHub />);
  expect((await screen.findByRole("link", { name: "Learning report" })).getAttribute("href")).toBe("/reports?kind=course&id=c1");
  fireEvent.click(screen.getByRole("tab", { name: "Announcements" }));
  expect(screen.getByText("announcements")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Market and withdrawal" }));
  expect(screen.getByText("listing course c1")).toBeTruthy();
  expect(screen.queryByTestId("hand-over")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "More actions" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Withdraw" }));
  await waitFor(() => expect(h.tasks.archiveCourse).toHaveBeenCalledWith("c1"));
  confirm.mockRestore();
});

it("lets an administrator hand the course to a learner", async () => {
  h.search.value = "edit=c1";
  h.auth.isAdmin = true;
  h.users.mockResolvedValue([{ id: "u1", username: "li", role: "student" }, { id: "u2", username: "boss", role: "admin" }]);
  h.tasks.handOverCourse.mockRejectedValue(new Error("That account cannot hold it."));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<MadeHub />);
  fireEvent.click(await screen.findByRole("tab", { name: "Market and withdrawal" }));
  const panel = await screen.findByTestId("hand-over");
  expect(within(panel).getAllByRole("option").map((option) => option.textContent)).toEqual(["Choose a learner…", "li"]);
  fireEvent.change(within(panel).getByRole("combobox"), { target: { value: "u1" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Hand over" }));
  expect((await within(panel).findByRole("alert")).textContent).toBe("That account cannot hold it.");
  confirm.mockRestore();
});
