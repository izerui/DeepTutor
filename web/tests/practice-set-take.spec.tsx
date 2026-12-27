import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const { api, t } = vi.hoisted(() => ({
  api: { takeSet: vi.fn(), submitSet: vi.fn() },
  // Stable like the real i18next ``t``: effects depend on it.
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t }) }));
vi.mock("@/context/AppShellContext", () => ({ useAppShell: () => ({ sidebarCollapsed: false, setSidebarCollapsed: vi.fn() }) }));
vi.mock("@/lib/practice-sets-api", () => api);

import { TakeSet } from "@/components/practice-sets/TakeSet";

const view = {
  id: "ps1", title: "Week 1", description: "", status: "published", current_revision: 1,
  reveal: "after_submit", created_at: 0, updated_at: 0, teacher: "tina",
  answers_revealed: false, submissions: [], latest_results: [],
  questions: [
    { question_id: "q1", question: "2 + 2 = ?", question_type: "choice", options: { A: "3", B: "4" }, points: 1 },
    { question_id: "q2", question: "Explain gravity.", question_type: "written", options: {}, points: 2 },
  ],
};

beforeEach(() => {
  sessionStorage.clear();
  api.takeSet.mockReset().mockResolvedValue(view);
  api.submitSet.mockReset().mockResolvedValue({
    submission_id: "s1", score: 1, max_score: 3, answers_revealed: true,
    results: [
      { question_id: "q1", result: "correct", points: 1, max_points: 1, feedback: "", correct_answer: "B" },
      { question_id: "q2", result: "incorrect", points: 0, max_points: 2, feedback: "Too short", correct_answer: "Mass" },
    ],
  });
});

it("submits the chosen answers and shows per-question results", async () => {
  render(<TakeSet setId="ps1" />);
  fireEvent.click(await screen.findByLabelText(/4/));
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Things fall" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Submit" })[0]);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Score 1 / 3"));
  const [setId, answers] = api.submitSet.mock.calls[0];
  expect(setId).toBe("ps1");
  expect(answers).toEqual({ q1: "B", q2: "Things fall" });
  expect(screen.getByText("Too short")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Answer again" })[0]).toBeTruthy();
});

it("reopening a set shows the last attempt with its score and answers, never a deadline", async () => {
  api.takeSet.mockResolvedValue({
    ...view,
    answers_revealed: true,
    submissions: [{ id: "s1", revision: 1, submitted_at: 1, score: 1, max_score: 3 }],
    latest_revision: 1,
    latest_results: [
      { question_id: "q1", result: "correct", points: 1, max_points: 1, answer: "B" },
      { question_id: "q2", result: "incorrect", points: 0, max_points: 2, answer: "Things fall" },
    ],
  });
  render(<TakeSet setId="ps1" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Score 1 / 3");
  expect(screen.getByText("Wrong answers were added to your mistakes.")).toBeTruthy();
  expect(screen.getByLabelText("Your answer")).toHaveValue("Things fall");
  expect(screen.queryByText(/deadline|Due /)).toBeNull();
  expect(screen.getAllByRole("button", { name: "Answer again" })[0]).toBeTruthy();
});

it("tells the learner an answer the AI could not grade will be graded later", async () => {
  api.submitSet.mockResolvedValue({
    submission_id: "s1", score: 1, max_score: 3, answers_revealed: true,
    results: [
      { question_id: "q1", result: "correct", points: 1, max_points: 1, feedback: "", correct_answer: "B" },
      { question_id: "q2", result: "ungraded", points: 0, max_points: 2, feedback: "", correct_answer: "Mass" },
    ],
  });
  render(<TakeSet setId="ps1" />);
  fireEvent.click(await screen.findByLabelText(/4/));
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Things fall" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Submit" })[0]);
  expect(await screen.findByText("AI couldn't grade this question yet; it will be graded automatically later.")).toBeTruthy();
});

it("answers by number keys, marks a question with F and says so before handing in", async () => {
  const asked = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<TakeSet setId="ps1" />);
  await screen.findByLabelText(/4/);
  fireEvent.keyDown(window, { key: "2" });
  expect(screen.getByLabelText(/4/)).toBeChecked();
  fireEvent.keyDown(window, { key: "f" });
  expect(screen.getByRole("button", { name: "Question 1, Answered, Marked to come back to" })).toBeTruthy();
  // A number typed into an answer is just a number.
  const written = screen.getByLabelText("Your answer");
  fireEvent.keyDown(written, { key: "1" });
  expect(screen.getByLabelText(/4/)).toBeChecked();
  await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: "Submit" })[0]); });
  expect(asked.mock.calls[0][0]).toContain("1 questions are unanswered. Submit anyway?");
  expect(asked.mock.calls[0][0]).toContain("1 are still marked to come back to.");
  expect(api.submitSet).not.toHaveBeenCalled();
});

it("keeps an unfinished paper through a reload, and forgets it once handed in", async () => {
  sessionStorage.setItem("deeptutor.paper.ps1.1", JSON.stringify({ answers: { q1: "B", q2: "Mass" }, flags: ["q2"], seconds: 75 }));
  render(<TakeSet setId="ps1" />);
  expect(await screen.findByLabelText(/4/)).toBeChecked();
  expect(screen.getByRole("timer")).toHaveTextContent("01:15");
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getAllByRole("button", { name: "Submit" })[0]);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Score 1 / 3"));
  // Pauses and the time before the reload are told apart from the clock on the wall.
  expect(Date.now() / 1000 - api.submitSet.mock.calls[0][2]).toBeGreaterThan(70);
  expect(sessionStorage.getItem("deeptutor.paper.ps1.1")).toBeNull();
});
