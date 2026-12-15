import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CoursesShelf from "@/components/courses/CoursesShelf";
import { initI18n } from "@/i18n/init";
import { listCourses } from "@/lib/courses-api";

initI18n("en");

vi.mock("@/lib/courses-api", () => ({
  DEFAULT_COURSE_COLORS: ["#C65D2E"],
  listCourses: vi.fn(() =>
    Promise.reject(
      new Error("This learning account cannot use the reading surface.")
    )
  ),
  createCourse: vi.fn(),
  getCourseState: vi.fn(() => new Promise(() => {})),
}));

vi.mock("@/lib/session-api", () => ({
  listAllSessions: vi.fn(() => Promise.resolve([])),
}));

describe("courses shelf", () => {
  it("shows an authorization failure instead of an empty shelf", async () => {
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

    expect(await screen.findByText(/Materials/)).toHaveTextContent(/^Materials 1$/);
    expect(screen.getByText(/Conversations/)).toHaveTextContent(/^Conversations 0$/);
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
    expect(await within(card).findByText("Mastery Path 5 / 12")).toBeTruthy();
    expect(within(card).getByText("42%")).toBeTruthy();
    expect(within(card).getByText("Recommended next")).toBeTruthy();
    expect(within(card).getByText("2 reviews due")).toBeTruthy();
    expect(within(card).getByRole("link", { name: "Start studying this subject" }).getAttribute("href")).toBe("/courses/c1");
    expect(within(card).getByRole("link", { name: "Chat" }).getAttribute("href")).toContain("course=c1");
  });
});
