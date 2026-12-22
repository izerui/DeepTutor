import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Requirements trace: dead ends and leftover wording (traceability #1, #3–#7, #9, #10).
const { auth, catalog, practice, tasks, admin, workbench, router, search, t } = vi.hoisted(() => ({
  auth: { value: { isAdmin: false, enabled: true, loading: false } },
  catalog: { listReviewQueue: vi.fn(), listReviewListed: vi.fn(), getReviewItem: vi.fn(), getLearnerReport: vi.fn(),
    getReportPoints: vi.fn(), getLearnerDetail: vi.fn() },
  practice: { listMySets: vi.fn(), listAssigned: vi.fn(), listWithdrawable: vi.fn() },
  tasks: { getHome: vi.fn(), listMyTasks: vi.fn(), listAssignedTasks: vi.fn(), getAssignedTask: vi.fn(), listAssignedCourses: vi.fn(),
    listMyCourses: vi.fn(), getCourse: vi.fn(), handOverCourse: vi.fn() },
  admin: { listUsers: vi.fn() },
  workbench: { getWorkbench: vi.fn() },
  router: { replace: vi.fn(), push: vi.fn() },
  search: { value: "" },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => auth.value }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock("@/lib/catalog-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/catalog-api")>("@/lib/catalog-api")),
  ...catalog,
}));
vi.mock("@/lib/practice-sets-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/practice-sets-api")>("@/lib/practice-sets-api")),
  ...practice,
}));
vi.mock("@/lib/tasks-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/tasks-api")>("@/lib/tasks-api")),
  ...tasks,
}));
vi.mock("@/lib/practice-api", () => ({
  getPracticeSummary: () => Promise.resolve({ due: 0, open_mistakes: 0 }),
}));
vi.mock("@/lib/admin-api", () => admin);
vi.mock("@/lib/workbench-api", () => ({
  ...workbench,
  getSchoolAiLimit: vi.fn(() => Promise.resolve(0)), setSchoolAiLimit: vi.fn(), getMyAiUsage: vi.fn(() => Promise.resolve(null)),
  AI_LIMIT_PRESETS: [{ tokens: 0, label: "No limit" }],
}));
vi.mock("@/components/practice-sets/TakeSet", () => ({ TakeSet: ({ setId }: { setId: string }) => <p>{`take ${setId}`}</p> }));
vi.mock("@/components/practice-sets/SetEditor", () => ({ SetEditor: ({ setId }: { setId: string }) => <p>{`edit ${setId}`}</p> }));
vi.mock("@/components/tasks/LearnerLessonDetail", () => ({
  LearnerLessonDetail: ({ task, onChanged }: { task: AssignedTask; onChanged: (next: AssignedTask) => void }) => (
    <div>
      <p>{`open ${task.title}`}</p>
      <button type="button" onClick={() => onChanged({ ...task, state: "completed" })}>{`finish ${task.title}`}</button>
    </div>
  ),
}));
vi.mock("@/components/catalog/MyListings", () => ({ MyListings: () => null }));
vi.mock("@/components/catalog/AdminNav", () => ({ usePendingReviews: () => 0, AdminNav: () => null }));
vi.mock("@/components/catalog/ListingPanel", () => ({ ListingPanel: () => null }));
vi.mock("@/components/catalog/Announcements", () => ({ AnnouncementsPanel: () => null }));
vi.mock("@/components/catalog/CatalogPreview", () => ({ CatalogPreview: () => null }));

import ReviewDesk from "@/components/catalog/ReviewDesk";
import LearnerReportPage from "@/components/catalog/LearnerReport";
import HomeRoute from "@/components/home/HomeRoute";
import LearnerHome from "@/components/home/LearnerHome";
import { JoinedSection } from "@/components/learning/MyLearningSections";
import { authorTaskHref } from "@/components/home/task-links";
import { notificationText } from "@/components/notifications/NotificationBell";
import PracticeSetsHub from "@/components/practice-sets/PracticeSetsHub";
import { CourseAuthorView } from "@/components/tasks/Courses";
import { activeLearners, HandOverPanel } from "@/components/tasks/HandOver";
import TasksHub from "@/components/tasks/TasksHub";
import type { UserRecord } from "@/lib/admin-api";
import type { CatalogEntry } from "@/lib/catalog-api";
import type { AppNotification } from "@/lib/notifications-api";
import type { AssignedSet } from "@/lib/practice-sets-api";
import type { AssignedTask, HomeData } from "@/lib/tasks-api";

// Spec 2026-11-05: one learner role; every learner also authors.
const learner = { isAdmin: false, enabled: true, loading: false };
const administrator = { ...learner, isAdmin: true };

beforeEach(() => {
  for (const group of [catalog, practice, tasks, admin, workbench]) {
    for (const fn of Object.values(group)) (fn as ReturnType<typeof vi.fn>).mockReset();
  }
  router.replace.mockReset();
  router.push.mockReset();
  search.value = "";
  auth.value = learner;
  practice.listWithdrawable.mockResolvedValue([]);
  practice.listMySets.mockResolvedValue([]);
  workbench.getWorkbench.mockResolvedValue({ role: "learner", sent: [] });
  tasks.listAssignedCourses.mockResolvedValue([]);
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

const assignedSet = (over: Partial<AssignedSet> = {}): AssignedSet => ({
  id: "set_x", title: "Fractions", status: "published", current_revision: 1, teacher: "tina",
  submissions: 0, best_score: null, max_score: 10, ...over,
} as AssignedSet);

const home = (over: Partial<HomeData> = {}): HomeData => ({
  assigned: [], history_count: 0, mine: [], market: [], announcements: [], joined: [], ...over,
});

// ── #1 ──

it("opens practice sets on what a learner joined, next to their own sets", async () => {
  practice.listAssigned.mockResolvedValue([assignedSet()]);
  render(<PracticeSetsHub />);
  expect(await screen.findByText("Fractions")).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Practice sets I joined" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("tab", { name: "My practice sets" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  expect(screen.getByText("take set_x")).toBeTruthy();
});

it("lays practice sets out like the prototype: a side menu with counts, the part's own heading (practice-sets.html)", async () => {
  practice.listAssigned.mockResolvedValue([assignedSet(), assignedSet({ id: "set_y", title: "Decimals" })]);
  practice.listMySets.mockResolvedValue([{ id: "set_own", title: "Mine", status: "draft", current_revision: 0 }]);
  render(<PracticeSetsHub />);
  const menu = await screen.findByRole("navigation", { name: "Practice sets" });
  const joined = within(menu).getByRole("button", { name: /Practice sets I joined/ });
  await waitFor(() => expect(joined.textContent).toContain("2"));
  expect(joined.getAttribute("aria-current")).toBe("page");
  expect(within(menu).getByRole("button", { name: /My practice sets/ }).textContent).toContain("1");
  expect(screen.getByRole("heading", { level: 1, name: "Practice sets I joined" })).toBeTruthy();
  // Wrong answers go to the practice page's mistakes (prototype ps-tip).
  expect(screen.getByRole("link", { name: "Practice › Mistakes" }).getAttribute("href")).toBe("/learning/practice?tab=mistakes");
  fireEvent.click(within(menu).getByRole("button", { name: /My practice sets/ }));
  expect(await screen.findByRole("heading", { level: 1, name: "My practice sets" })).toBeTruthy();
  expect(within(menu).getByRole("button", { name: /My practice sets/ }).getAttribute("aria-current")).toBe("page");
});

it("shows one's own sets as cards that open the editor full width (prototype practice-sets.html 我出的练习)", async () => {
  search.value = "tab=mine";
  practice.listAssigned.mockResolvedValue([]);
  practice.listMySets.mockResolvedValue([
    { id: "set_pub", title: "Limits drill", status: "published", current_revision: 2, attempts_limit: 3, score_mode: "first", submitted_students: 4 },
    { id: "set_draft", title: "Series draft", status: "draft", current_revision: 0, attempts_limit: null, score_mode: "best" },
  ]);
  render(<PracticeSetsHub />);
  const cards = await screen.findAllByTestId("my-set-card");
  expect(cards).toHaveLength(2);
  const published = within(cards[0]);
  expect(published.getByText("Limits drill")).toBeTruthy();
  expect(published.getByText("Published")).toBeTruthy();
  expect(published.getByText("At most 3 attempts · Score counts: first attempt")).toBeTruthy();
  expect(published.getByText("4")).toBeTruthy();
  expect(published.getByRole("link", { name: "Scores" }).getAttribute("href")).toBe("/practice-sets/results?set=set_pub");
  const draft = within(cards[1]);
  expect(draft.getByText("Not published yet; only you can see it.")).toBeTruthy();
  expect(draft.queryByRole("link", { name: "Scores" })).toBeNull();
  fireEvent.click(draft.getByRole("button", { name: "Edit" }));
  expect(screen.getByText("edit set_draft")).toBeTruthy();
  expect(screen.queryByTestId("my-set-card")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Back to my practice sets" }));
  expect(await screen.findAllByTestId("my-set-card")).toHaveLength(2);
});

it("opens a sent set from its link for a learner", async () => {
  search.value = "set=set_r";
  practice.listAssigned.mockResolvedValue([]);
  render(<PracticeSetsHub />);
  expect(await screen.findByText("take set_r")).toBeTruthy();
});

// ── #3 ──

it("opens someone else's set in the Joined tab to answer, and one's own in the editor", async () => {
  search.value = "set=set_other";
  practice.listMySets.mockResolvedValue([{ id: "set_own", title: "Mine", status: "published", current_revision: 1 }]);
  practice.listAssigned.mockResolvedValue([]);
  const { unmount } = render(<PracticeSetsHub />);
  expect(await screen.findByText("take set_other")).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Practice sets I joined" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.queryByText("edit set_other")).toBeNull();
  unmount();

  search.value = "set=set_own";
  render(<PracticeSetsHub />);
  expect(await screen.findByText("edit set_own")).toBeTruthy();
  expect(screen.getByRole("tab", { name: "My practice sets" }).getAttribute("aria-selected")).toBe("true");
});

it("lists the sets one joined under their own tab", async () => {
  practice.listMySets.mockResolvedValue([]);
  practice.listAssigned.mockResolvedValue([assignedSet({ id: "set_j", title: "Joined quiz" })]);
  render(<PracticeSetsHub />);
  fireEvent.click(await screen.findByRole("tab", { name: "Practice sets I joined" }));
  expect(await screen.findByText("Joined quiz")).toBeTruthy();
});

// ── #5 ──

const user = (over: Partial<UserRecord>): UserRecord => ({ id: "u", username: "u", role: "learner", created_at: "", ...over });

it("hands over only to active learners, after confirming", async () => {
  const users = [
    user({ id: "u_zoe", username: "zoe" }),
    user({ id: "u_gone", username: "gone", disabled: true }),
    user({ id: "u_sam", username: "sam", role: "admin" }),
    user({ id: "u_amy", username: "amy" }),
  ];
  expect(activeLearners(users).map((u) => u.username)).toEqual(["amy", "zoe"]);
  admin.listUsers.mockResolvedValue(users);
  const handOver = vi.fn(() => Promise.resolve());
  const onDone = vi.fn();
  render(<HandOverPanel handOver={handOver} onDone={onDone} />);
  const select = await screen.findByRole("combobox", { name: "Learner" });
  expect(within(select).queryByRole("option", { name: "gone" })).toBeNull();
  expect(within(select).queryByRole("option", { name: "sam" })).toBeNull();
  const button = screen.getByRole("button", { name: "Hand over" }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.change(select, { target: { value: "u_zoe" } });
  fireEvent.click(button);
  expect(window.confirm).toHaveBeenCalledWith("Hand it over to zoe? You will no longer hold it.");
  await waitFor(() => expect(onDone).toHaveBeenCalled());
  expect(handOver).toHaveBeenCalledWith("u_zoe");
});

it("offers administrators to hand a course over and shows the server's reason", async () => {
  auth.value = administrator;
  admin.listUsers.mockResolvedValue([user({ id: "u_zoe", username: "zoe" })]);
  tasks.listMyCourses.mockResolvedValue([{ id: "crs_1", title: "Physics", status: "published", task_count: 0, updated_at: 1 }]);
  tasks.listMyTasks.mockResolvedValue([]);
  tasks.getCourse.mockResolvedValue({ id: "crs_1", title: "Physics", description: "", status: "published", published_at: 1, tasks: [] });
  tasks.handOverCourse.mockRejectedValueOnce(new Error("Choose an active learner."));
  render(<CourseAuthorView isAdmin />);
  fireEvent.click(await screen.findByRole("button", { name: /Physics/ }));
  const panel = await screen.findByTestId("hand-over");
  fireEvent.change(await within(panel).findByRole("combobox", { name: "Learner" }), { target: { value: "u_zoe" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Hand over" }));
  expect(await within(panel).findByRole("alert")).toBeTruthy();
  expect(tasks.handOverCourse).toHaveBeenCalledWith("crs_1", "u_zoe");

  tasks.handOverCourse.mockResolvedValueOnce({ course: { id: "crs_1", owner_user_id: "u_zoe" } });
  tasks.listMyCourses.mockResolvedValue([]);
  fireEvent.click(within(panel).getByRole("button", { name: "Hand over" }));
  await waitFor(() => expect(screen.queryByTestId("course-editor")).toBeNull());
});

it("offers no hand-over to learners", async () => {
  tasks.listMyCourses.mockResolvedValue([{ id: "crs_1", title: "Physics", status: "draft", task_count: 0, updated_at: 1 }]);
  tasks.listMyTasks.mockResolvedValue([]);
  tasks.getCourse.mockResolvedValue({ id: "crs_1", title: "Physics", description: "", status: "draft", published_at: null, tasks: [] });
  render(<CourseAuthorView isAdmin={false} />);
  fireEvent.click(await screen.findByRole("button", { name: /Physics/ }));
  await screen.findByTestId("course-editor");
  expect(screen.queryByTestId("hand-over")).toBeNull();
  expect(admin.listUsers).not.toHaveBeenCalled();
});

// ── #6 ──

const joinedHome = home({
  joined: [
    { kind: "practice_set", id: "set_9", title: "Optics drill", joined_at: 2, study: { kind: "practice_set", id: "set_9" } },
    { kind: "course", id: "crs_9", title: "Mechanics", joined_at: 1, study: { kind: "course", id: "crs_9" } },
  ],
  announcements: [{ id: "a1", author: "tina", text: "Exam on Friday", pinned: false, created_at: 1, kind: "course", item_id: "crs_9", item_title: "Mechanics" }],
});

it("shows a learner what they joined on My learning, and the announcements on the desk", async () => {
  tasks.getHome.mockResolvedValue(joinedHome);
  render(<JoinedSection items={joinedHome.joined ?? []} />);
  const joined = screen.getByTestId("home-joined");
  expect(within(joined).getByRole("heading", { name: "What I joined" })).toBeTruthy();
  expect(within(joined).getByRole("link", { name: /Optics drill/ }).getAttribute("href")).toBe("/practice-sets?set=set_9");
  expect(within(joined).getByRole("link", { name: /Mechanics/ }).getAttribute("href")).toBe("/tasks?course=crs_9");
  render(<LearnerHome />);
  expect(await screen.findByText("Exam on Friday")).toBeTruthy();
});

it("gives an administrator the same study desk as everyone (2026-12-02)", async () => {
  auth.value = administrator;
  tasks.getHome.mockResolvedValue(joinedHome);
  render(<HomeRoute />);
  expect(await screen.findByText("Exam on Friday")).toBeTruthy();
  expect(screen.getByTestId("desk-start")).toBeTruthy();
  expect(screen.queryByTestId("admin-home")).toBeNull();
});

it("keeps the desk free of what one joined, under neutral wording", async () => {
  tasks.getHome.mockResolvedValue(joinedHome);
  render(<LearnerHome />);
  expect(await screen.findByText("Exam on Friday")).toBeTruthy();
  expect(screen.queryByTestId("home-joined")).toBeNull();
  expect(screen.queryByText(/class|teacher|student/i)).toBeNull();
});

// ── #7 ──

it("sends /start?task= to one's own task or to the courses one joined", async () => {
  expect(authorTaskHref("t_1", true)).toBe("/tasks?task=t_1");
  expect(authorTaskHref("t_1", false)).toBe("/tasks?tab=joined&task=t_1");
  expect(authorTaskHref("practice_set:set_1", false)).toBe("/practice-sets?set=set_1");
  expect(authorTaskHref("mastery_path:tpl_1", false)).toContain("assigned_tpl_1");

  // A learner: a task of a joined course opens on the home; their own task in its editor.
  search.value = "task=t_other";
  tasks.getHome.mockResolvedValue(home());
  tasks.getAssignedTask.mockResolvedValue({ key: "t_other", title: "Lab report" } as AssignedTask);
  tasks.listMyTasks.mockResolvedValue([{ id: "t_mine" }]);
  const first = render(<HomeRoute />);
  expect(await screen.findByText("open Lab report")).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
  first.unmount();

  search.value = "task=t_mine";
  tasks.getAssignedTask.mockRejectedValue(new Error("Not found"));
  const second = render(<HomeRoute />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/tasks?task=t_mine"));
  second.unmount();

  // An administrator is sent on directly.
  auth.value = administrator;
  router.replace.mockReset();
  search.value = "task=t_other";
  render(<HomeRoute />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/tasks?tab=joined&task=t_other"));
});

it("opens the task of a joined course from ?tab=joined&task=", async () => {
  search.value = "tab=joined&task=t_other";
  tasks.listAssignedTasks.mockResolvedValue([]);
  tasks.getAssignedTask.mockResolvedValue({ key: "t_other", title: "Lab report" } as AssignedTask);
  render(<TasksHub />);
  expect(screen.getByRole("tab", { name: "Courses tab: learning" }).getAttribute("aria-selected")).toBe("true");
  expect(await screen.findByText("open Lab report")).toBeTruthy();
  expect(tasks.getAssignedTask).toHaveBeenCalledWith("t_other");
});

it("recounts a course's done tasks once a task in it is finished", async () => {
  search.value = "tab=joined&task=t_other";
  tasks.listAssignedTasks.mockResolvedValue([]);
  tasks.getAssignedTask.mockResolvedValue({ key: "t_other", title: "Lab report" } as AssignedTask);
  render(<TasksHub />);
  fireEvent.click(await screen.findByRole("button", { name: "finish Lab report" }));
  // The course cards read the courses again, so their "done" count follows.
  await waitFor(() => expect(tasks.listAssignedCourses).toHaveBeenCalledTimes(2));
});

// ── #9 ──

const listed = (over: Partial<CatalogEntry>): CatalogEntry => ({
  kind: "course", id: "c", owner_id: "u_t", status: "listed", title: "", summary: "", stages: [], subjects: [], grades: [],
  difficulty: "", tags: [], approved_once: true, migrated: false, reason: "", submitted_at: null, listed_at: 1, updated_at: 1,
  needs_classification: false, learners: 0, author: "tina", author_role: "learner", ...over,
});

it("marks listings that need classification in the market tab and filters to them", async () => {
  auth.value = administrator;
  catalog.listReviewQueue.mockResolvedValue([]);
  catalog.listReviewListed.mockResolvedValue([
    listed({ id: "c1", title: "Migrated optics", needs_classification: true }),
    listed({ id: "c2", title: "Classified waves" }),
  ]);
  render(<ReviewDesk />);
  fireEvent.click(screen.getByRole("tab", { name: "In the market" }));
  const list = await screen.findByRole("list", { name: "Listings" });
  expect(within(list).getAllByTestId("needs-classification")).toHaveLength(1);
  expect(within(list).getByText("Classified waves")).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox", { name: "Only those needing classification" }));
  expect(within(screen.getByRole("list", { name: "Listings" })).queryByText("Classified waves")).toBeNull();
  expect(screen.getByText("Migrated optics")).toBeTruthy();
});

// ── #10 ──

const note = (kind: string, params: Record<string, unknown>): AppNotification =>
  ({ id: "n", kind, params, link: "", count: 1, created_at: 1, read: false });

it("words withdrawn material without teachers or classes", () => {
  expect(notificationText(note("material_withdrawn", { title: "Optics path", material: "Lenses", count: 7 }), t))
    .toBe("Material “Lenses” cited by “Optics path” is no longer available (7 learners affected)");
});
