import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CoursesShelf from "@/components/courses/CoursesShelf";
import { initI18n } from "@/i18n/init";
import { listCourses } from "@/lib/courses-api";

initI18n("en");

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useRouter: () => ({ push, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
const setPendingPrompt = vi.fn();
vi.mock("@/lib/pending-prompt", () => ({
  setPendingPrompt: (...args: unknown[]) => setPendingPrompt(...args),
}));

vi.mock("@/lib/courses-api", () => ({
  DEFAULT_COURSE_COLORS: ["#C65D2E"],
  listCourses: vi.fn(() =>
    Promise.reject(
      new Error("This learning account cannot use the reading surface.")
    )
  ),
  createCourse: vi.fn(),
  getCourseState: vi.fn(() => new Promise(() => {})),
  updateCourse: vi.fn(() => Promise.resolve({})),
  deleteCourse: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/session-api", () => ({
  listAllSessions: vi.fn(() => Promise.resolve([])),
}));

describe("courses shelf", () => {
  it("shows an authorization failure instead of an empty shelf", async () => {
    // Stated here, not only as the mock's default: another test sets a lasting value.
    vi.mocked(listCourses).mockRejectedValueOnce(
      new Error("This learning account cannot use the reading surface.")
    );
    render(<CoursesShelf />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "This learning account cannot use the reading surface."
    );
    expect(
      screen.queryByRole("button", { name: "Create your first subject" })
    ).not.toBeInTheDocument();
  });

  it("separates each count from its label on a subject card", async () => {
    vi.mocked(listCourses).mockResolvedValueOnce([
      {
        id: "c1",
        name: "Calculus",
        description: "",
        color: "#C65D2E",
        status: "active",
        resources: [{ kind: "book", id: "b1" }],
      },
    ] as never);
    render(<CoursesShelf />);

    const card = await screen.findByTestId("subject-card");
    const counts = within(card).getAllByRole("definition").map((value) => `${value.previousElementSibling?.textContent} ${value.textContent}`);
    expect(counts).toEqual(["Materials 1", "Conversations 0", "Not right yet 0"]);
  });
});

// Prototype learning.html `.lg-sub`: a face, the goal, mastery-path progress,
// the recommended next step, and "start studying" with a chat beside it.
describe("subject card", () => {
  it("shows path progress, the recommended next step and two ways in", async () => {
    const api = await import("@/lib/courses-api");
    vi.mocked(listCourses).mockResolvedValueOnce([
      { id: "c1", name: "Calculus", description: "Aim for 130", color: "#C65D2E", status: "active", resources: [{ kind: "book", id: "b1" }] },
    ] as never);
    vi.mocked(api.getCourseState).mockResolvedValueOnce({
      mastery: { paths: [{ path_id: "p1", name: "Limits", objectives_total: 12, objectives_mastered: 5, stage: "", weak_points: [] }] },
      next_steps: [{ kind: "practice_review", count: 2 }],
    } as never);
    render(<CoursesShelf />);

    const card = await screen.findByTestId("subject-card");
    expect(await within(card).findByText("Limits")).toBeTruthy();
    expect(within(card).getAllByText("5 / 12")).toHaveLength(2);
    expect(within(card).getByText("Recommended next")).toBeTruthy();
    expect(within(card).getByText("2 reviews due")).toBeTruthy();
    expect(within(card).getByRole("link", { name: "Start studying this subject" }).getAttribute("href")).toBe("/courses/c1");
    expect(within(card).getByRole("link", { name: "Chat" }).getAttribute("href")).toContain("course=c1");
  });

  // Decision 2026-12-22: the recommendation is also the way in.
  it("takes the recommended next step in one click, with its opening line", async () => {
    const api = await import("@/lib/courses-api");
    vi.mocked(listCourses).mockResolvedValueOnce([
      { id: "c1", name: "Calculus", description: "", color: "#C65D2E", status: "active", resources: [{ kind: "mastery_path", id: "p1" }] },
    ] as never);
    vi.mocked(api.getCourseState).mockResolvedValueOnce({
      mastery: { paths: [] },
      next_steps: [{ kind: "continue_path", path_id: "p1", name: "Limits", done: 1, total: 4, weak_point: "" }],
    } as never);
    render(<CoursesShelf />);

    const step = await screen.findByTestId("subject-next-step");
    expect(step.getAttribute("aria-label")).toContain("Keep going");
    fireEvent.click(step);
    expect(setPendingPrompt).toHaveBeenCalledWith("Continue this path from where I stopped.", "mastery_path");
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][0]).toContain("p1");
    expect(push.mock.calls[0][0]).toContain("course=c1");
  });
});

// Prototype learning.html `.lg-dots`: each subject card has a menu to edit,
// archive or delete it, without opening the subject first.
describe("subject card menu", () => {
  const one = [{ id: "c1", name: "Calculus", description: "", color: "#C65D2E", status: "active", resources: [] }];

  it("edits on the subject page, archives in place, and deletes after confirming", async () => {
    const api = await import("@/lib/courses-api");
    vi.mocked(listCourses).mockResolvedValue(one as never);
    render(<CoursesShelf />);
    const card = await screen.findByTestId("subject-card");

    fireEvent.click(within(card).getByRole("button", { name: "Subject actions" }));
    expect(screen.getByRole("menuitem", { name: /Edit subject/ }).getAttribute("href")).toBe("/courses/c1?edit=1");

    fireEvent.click(screen.getByRole("menuitem", { name: /Archive subject/ }));
    await waitFor(() => expect(api.updateCourse).toHaveBeenCalledWith("c1", { status: "archived" }));
    expect(await within(screen.getByTestId("subject-row")).findByText("Archived")).toBeTruthy();

    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    for (const times of [1, 2]) {
      expect(api.deleteCourse).not.toHaveBeenCalled();
      fireEvent.click(within(screen.getByTestId("subject-card")).getByRole("button", { name: "Subject actions" }));
      fireEvent.click(screen.getByRole("menuitem", { name: /Delete subject/ }));
      await waitFor(() => expect(confirm).toHaveBeenCalledTimes(times));
    }
    confirm.mockRestore();
    await waitFor(() => expect(api.deleteCourse).toHaveBeenCalledWith("c1"));
  });
});
