import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import PracticeRoutePage from "@/app/(workspace)/learning/practice/page";
import { initI18n } from "@/i18n/init";
import * as api from "@/lib/practice-api";
import * as sets from "@/lib/practice-sets-api";
import type { NotebookEntry } from "@/lib/notebook-api";

// The mistake book (prototype mistakes.html): five tabs with their counts, the
// scope and import; what is due opens on the first question.
let query = "";
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(query),
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/learning/practice",
}));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, loading: false }) }));
vi.mock("@/hooks/useChatWorkspaces", () => ({ useChatWorkspaces: () => ({ workspaces: [], error: "" }) }));
vi.mock("@/lib/courses-api", async original => ({
  ...(await original<typeof import("@/lib/courses-api")>()),
  listCourses: vi.fn(async () => [{ id: "calc", name: "Calculus", status: "active" }]),
}));
vi.mock("@/components/space/question-bank", () => ({
  QuestionBankSection: ({ initialScope }: { initialScope?: { kind: string } }) => (
    <div>{initialScope?.kind === "unresolved" ? "Open mistakes list" : "Whole bank"}</div>
  ),
}));
vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({ content }: { content: string }) => <div>{content}</div>,
}));
vi.mock("@/lib/practice-api", async original => ({
  ...(await original<typeof api>()),
  getPracticeSummary: vi.fn(),
  getPracticeQueue: vi.fn(),
  getPracticeQuestion: vi.fn(),
  getPracticeInsight: vi.fn(),
  getPracticeAnalytics: vi.fn(),
}));
vi.mock("@/lib/practice-sets-api", async original => ({
  ...(await original<typeof sets>()),
  listAssigned: vi.fn(),
}));
vi.mock("@/lib/notebook-api", async original => ({
  ...(await original<typeof import("@/lib/notebook-api")>()),
  listNotebookEntries: vi.fn(),
}));
initI18n("en");

const entry = (id: number, question: string): NotebookEntry => ({
  id, session_id: "lesson", session_title: "Lesson", turn_id: "", question_id: `q${id}`,
  question, question_type: "single_choice", options: { A: "1", B: "e²" }, correct_answer: "B",
  explanation: "Rewrite it as the second limit.", difficulty: "", user_answer: "A",
  source: "deep_question" as NotebookEntry["source"], material_id: "", material_title: "", section_id: "", section_title: "",
  score_trend: "new", is_correct: false, resolved: false, bookmarked: false, followup_session_id: "",
  created_at: 1, updated_at: 1,
});

beforeEach(() => {
  vi.clearAllMocks();
  query = "";
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.mocked(api.getPracticeSummary).mockResolvedValue({
    total: 128, mistakes: 9, open_mistakes: 4, due: 3, overdue: 1, reviewed_today: 0,
    next_due_at: null, day_end: 100, timezone: "UTC",
  });
  vi.mocked(api.getPracticeQueue).mockResolvedValue([
    { entry: entry(1, "Find the limit of (1 + 2x)^(1/x)"), state: { version: 1, review_count: 1, is_mistake: true, due_at: 1 } },
    { entry: entry(2, "Compare the infinitesimals"), state: { version: 0, review_count: 0, is_mistake: false, due_at: 1 } },
  ]);
  vi.mocked(api.getPracticeQuestion).mockImplementation(async id => ({
    entry: entry(id, id === 1 ? "Find the limit of (1 + 2x)^(1/x)" : "Compare the infinitesimals"),
    state: { version: 1, review_count: 1, is_mistake: id === 1, due_at: 1 },
  }));
  vi.mocked(api.getPracticeInsight).mockResolvedValue({
    entry_id: 1, course_id: "calc", course_name: "Calculus", open_mistake: true, review_number: 2,
    timeline: [
      { kind: "captured", at: 1_700_000_000, rating: null, correct: false, self_report: false, answer: "A" },
      { kind: "review", at: 1_700_500_000, rating: "good", correct: true, self_report: false, answer: "B" },
      {
        kind: "review", at: 1_700_800_000, rating: "again", correct: false, self_report: false, answer: "A",
        reason: "Took 1/x as a constant",
      },
    ],
    preview: { again: Date.now() / 1000 + 600, good: Date.now() / 1000 + 3 * 86400 },
    mastery: {
      source: "path", name: "Two important limits", status: "mastered",
      attempts: [{ at: 1, correct: true }, { at: 2, correct: false }, { at: 3, correct: true }],
      correct_count: 2, path_id: "p", path_name: "Calculus path", module_name: "Limits", ordinal: 2,
      review_due_at: null,
    },
  });
  vi.mocked(sets.listAssigned).mockResolvedValue([
    { id: "s1", title: "Reading 2010–2024", description: "", status: "published", current_revision: 1,
      reveal: "after_submit", created_at: 1, updated_at: 1, teacher: "", submissions: 2,
      best_score: 14, max_score: 20, question_count: 20 },
    { id: "s2", title: "One a day · December", description: "", status: "published", current_revision: 1,
      reveal: "after_submit", created_at: 1, updated_at: 1, teacher: "", submissions: 0,
      best_score: null, max_score: null, question_count: 31 },
  ]);
  vi.mocked(api.getPracticeAnalytics).mockImplementation(async (_course, days = 30) => ({
    timezone: "UTC", days, start_date: "2026-11-01", end_date: "2026-12-01", updated_at: 1,
    totals: { questions: 10, mistakes: 3, reviews: days === 7 ? 84 : 100 },
    daily: [{ date: "2026-12-01", questions: 1, mistakes: 0, reviews: 4 }], sources: [],
    correct_reviews: 71, resolved_mistakes: 12, mastered_points: 5,
  }));
});

it("shows the five parts with their counts and opens today's review on the first question", async () => {
  render(<PracticeRoutePage />);
  const nav = await screen.findByRole("tablist", { name: "Mistake book" });
  await waitFor(() => expect(within(nav).getByRole("tab", { name: /Due for review\s*3/ })).toBeVisible());
  expect(within(nav).getByRole("tab", { name: /All questions\s*128/ })).toBeVisible();
  // The mistakes count is the open ones, not every question that was ever wrong.
  expect(within(nav).getByRole("tab", { name: /Not right yet\s*4/ })).toBeVisible();
  expect(within(nav).getByRole("tab", { name: /Practice sets\s*2/ })).toBeVisible();
  expect(within(nav).getByRole("tab", { name: "Practice analytics" })).toBeVisible();

  expect(await screen.findByText("Find the limit of (1 + 2x)^(1/x)")).toBeVisible();
  expect(screen.getByText("Up next")).toBeVisible();
  expect(screen.getByText("Compare the infinitesimals")).toBeVisible();
  expect(await screen.findByText("Where this question came from")).toBeVisible();
  expect(screen.getByText("Learning path · level 2")).toBeVisible();
  expect(screen.getByText("Today · review 2")).toBeVisible();
  // A wrong attempt in the history says why it was wrong.
  expect(screen.getByText("Took 1/x as a constant")).toBeVisible();
  expect(screen.getByText("Review 1")).toBeVisible();
  expect(screen.getByText("Answer it right this time and the mistake is closed")).toBeVisible();
  expect(screen.getByText("Two important limits")).toBeVisible();
  expect(screen.getByText("2 of the last 3 answers were right.", { exact: false })).toBeVisible();
  expect(await screen.findByText(/Today's review 1 \/ 2 · Calculus · Two important limits/)).toBeVisible();
});

it("switches parts through the address and opens mistakes on the open ones", async () => {
  render(<PracticeRoutePage />);
  const nav = await screen.findByRole("tablist", { name: "Mistake book" });
  fireEvent.click(within(nav).getByRole("tab", { name: /Not right yet/ }));
  expect(replace).toHaveBeenLastCalledWith("/learning/practice?tab=mistakes", { scroll: false });
  query = "tab=mistakes";
  render(<PracticeRoutePage />);
  expect(await screen.findByText("Open mistakes list")).toBeVisible();
});

it("narrows to one subject from the scope and keeps it in the address", async () => {
  render(<PracticeRoutePage />);
  const scope = (await screen.findAllByRole("combobox", { name: "Review scope" }))[0];
  await screen.findAllByRole("option", { name: "Only Calculus" });
  fireEvent.change(scope, { target: { value: "course:calc" } });
  expect(replace).toHaveBeenLastCalledWith("/learning/practice?course=calc", { scroll: false });
});

// Decision 2026-12-22: a mistake made today is not due until tomorrow, so with
// nothing due but mistakes open, the mistakes lead instead of a bare "done".
it("leads with the open mistakes when nothing is due and practises them in place", async () => {
  const notebook = await import("@/lib/notebook-api");
  vi.mocked(api.getPracticeQueue).mockResolvedValue([]);
  vi.mocked(notebook.listNotebookEntries).mockResolvedValue({ items: [entry(7, "Open one"), entry(8, "Open two")], total: 2 } as never);
  render(<PracticeRoutePage />);
  const card = await screen.findByTestId("practice-open-mistakes");
  expect(within(card).getByText("4 questions still wrong")).toBeVisible();
  expect(screen.queryByText("Today's review is done")).toBeNull();

  fireEvent.click(within(card).getByRole("button", { name: "See the mistakes" }));
  expect(replace).toHaveBeenLastCalledWith("/learning/practice?tab=mistakes", { scroll: false });

  fireEvent.click(within(card).getByRole("button", { name: "Go through them now" }));
  await waitFor(() =>
    expect(notebook.listNotebookEntries).toHaveBeenCalledWith(expect.objectContaining({ is_correct: false, resolved: false })),
  );
  await waitFor(() => expect(vi.mocked(api.getPracticeQuestion).mock.calls.some(([id]) => id === 7)).toBe(true));
});

it("says today's review is done when nothing is due and no mistake is open", async () => {
  vi.mocked(api.getPracticeQueue).mockResolvedValue([]);
  vi.mocked(api.getPracticeSummary).mockResolvedValue({
    total: 128, mistakes: 9, open_mistakes: 0, due: 0, overdue: 0, reviewed_today: 3,
    next_due_at: null, day_end: 100, timezone: "UTC",
  });
  render(<PracticeRoutePage />);
  expect(await screen.findByText("Today's review is done")).toBeVisible();
  expect(screen.queryByTestId("practice-open-mistakes")).toBeNull();
});

it("lists joined practice sets with the best score or the question count", async () => {
  query = "tab=sets";
  render(<PracticeRoutePage />);
  const rows = await screen.findAllByTestId("joined-set");
  expect(rows[0]).toHaveTextContent("14 / 20");
  expect(rows[1]).toHaveTextContent("31 questions");
  expect(rows[1]).toHaveTextContent("Not submitted yet");
  expect(screen.getByRole("link", { name: "Answer again" })).toHaveAttribute("href", "/practice-sets?set=s1");
  expect(screen.getByRole("link", { name: "Start" })).toHaveAttribute("href", "/practice-sets?set=s2");
});

it("shows this week's answers, accuracy, closed mistakes and mastered points", async () => {
  query = "tab=stats";
  render(<PracticeRoutePage />);
  expect(await screen.findByText("84")).toBeVisible();
  expect(screen.getByText("71%")).toBeVisible();
  expect(screen.getByText("12")).toBeVisible();
  expect(screen.getByText("5")).toBeVisible();
});
