import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import CourseDetailPage from "@/app/(utility)/courses/[courseId]/page";
import type { StudyCourse } from "@/lib/courses-api";

const fixture = vi.hoisted(() => ({
  course: null as StudyCourse | null,
  listCourses: vi.fn(),
  getCourseState: vi.fn(),
  deleteCourse: vi.fn(),
  listAllSessions: vi.fn(),
  push: vi.fn(),
  streaming: false,
  startNewConversation: vi.fn(),
  search: "",
}));

vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useRouter: () => ({ push: fixture.push, replace: vi.fn() }),
  useParams: () => ({ courseId: "course-1" }),
  useSearchParams: () => new URLSearchParams(fixture.search),
}));
vi.mock("@/lib/learning-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/learning-api")>()),
  fetchMasteryOverviews: vi.fn(async () => []),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/lib/courses-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/courses-api")>()),
  listCourses: (...args: unknown[]) => fixture.listCourses(...args),
  getCourseState: (...args: unknown[]) => fixture.getCourseState(...args),
  deleteCourse: (...args: unknown[]) => fixture.deleteCourse(...args),
}));
// The embedded course assistant runs on the chat runtime; these tests cover the
// page around it, so the session hook and the panel are stood in for.
vi.mock("@/hooks/useCourseStudySession", () => ({
  COURSE_STUDY_CAPABILITY: "course_study",
  useCourseStudySession: () => ({
    ready: true,
    error: null,
    sessionId: null,
    isStreaming: fixture.streaming,
    messages: [],
    startNewConversation: fixture.startNewConversation,
  }),
}));
vi.mock("@/components/courses/CourseAssistantPanel", () => ({
  default: ({ courseName }: { courseName: string }) => <section aria-label="Course assistant">{courseName}</section>,
}));
vi.mock("@/lib/session-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/session-api")>()),
  listAllSessions: (...args: unknown[]) => fixture.listAllSessions(...args),
}));

function makeCourse(): StudyCourse {
  return {
    id: "course-1",
    name: "Linear Algebra",
    description: "Vectors and matrices",
    color: "#C65D2E",
    created_at: 1,
    updated_at: 1,
    instructions: "",
    agent_notes: "",
    default_capability: "",
    default_persona: "",
    resources: [],
    syllabus: [],
    status: "active",
    archived_at: 0,
  };
}

async function openDeleteDialog() {
  fireEvent.click(screen.getByRole("button", { name: "Subject actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete subject" }));
  return screen.findByRole("alertdialog");
}

beforeEach(() => {
  fixture.course = makeCourse();
  fixture.listCourses.mockImplementation(async () => [fixture.course!]);
  fixture.listAllSessions.mockImplementation(async () => []);
  fixture.getCourseState.mockImplementation(async () => null);
  fixture.deleteCourse.mockImplementation(async () => undefined);
  fixture.push.mockReset();
  fixture.streaming = false;
  fixture.search = "";
});

it("shows a visible error and stays on the course page when deletion fails", async () => {
  fixture.deleteCourse.mockImplementation(async () => {
    throw new Error("offline");
  });
  render(<CourseDetailPage />);
  await screen.findByRole("heading", { name: "Linear Algebra" });

  const dialog = await openDeleteDialog();
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Delete subject" }),
  );

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("offline");
  expect(fixture.push).not.toHaveBeenCalled();
  // The dialog stays open so the failure is seen in context and retry is possible.
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

it("navigates back to the course list only after a successful deletion", async () => {
  render(<CourseDetailPage />);
  await screen.findByRole("heading", { name: "Linear Algebra" });

  const dialog = await openDeleteDialog();
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Delete subject" }),
  );

  await waitFor(() =>
    expect(fixture.push).toHaveBeenCalledWith("/courses"),
  );
  expect(fixture.deleteCourse).toHaveBeenCalledWith("course-1");
  expect(screen.queryByRole("alert")).toBeNull();
});

it("lists the learner's subjects beside the course assistant", async () => {
  fixture.listCourses.mockImplementation(async () => [
    fixture.course!,
    { ...makeCourse(), id: "course-2", name: "Calculus" },
  ]);
  render(<CourseDetailPage />);
  await screen.findByRole("heading", { name: "Linear Algebra" });
  const subjects = screen.getByRole("complementary", { name: "My subjects" });
  expect(within(subjects).getByRole("link", { name: /Calculus/ })).toHaveAttribute("href", "/courses/course-2");
  expect(within(subjects).getByRole("link", { name: /Linear Algebra/ })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("region", { name: "Course assistant" })).toBeInTheDocument();
});

it("re-reads the subject when an assistant turn settles", async () => {
  fixture.streaming = true;
  const view = render(<CourseDetailPage />);
  await screen.findByRole("heading", { name: "Linear Algebra" });
  const before = fixture.getCourseState.mock.calls.length;
  fixture.streaming = false;
  view.rerender(<CourseDetailPage />);
  await waitFor(() => expect(fixture.getCourseState.mock.calls.length).toBeGreaterThan(before));
  expect(fixture.getCourseState).toHaveBeenLastCalledWith("course-1", { force: true });
});

it("opens the edit dialog when a subject card's Edit leads here", async () => {
  fixture.search = "edit=1";
  render(<CourseDetailPage />);
  await screen.findByRole("heading", { name: "Linear Algebra" });
  expect(await screen.findByRole("dialog", { name: "Edit subject" })).toBeInTheDocument();
});
