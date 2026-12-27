import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { QuestionAnswers, QuestionOrigin } from "@/components/space/question-bank/QuestionDetail";
import { PracticeInsights } from "@/components/learning/practice/PracticeInsights";
import { initI18n } from "@/i18n/init";
import type { NotebookEntry } from "@/lib/notebook-api";
import * as api from "@/lib/practice-api";
import { practiceMarkdown } from "@/lib/practice-content";

let query = "course=course-a&view=mistakes";
const replace = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(query),
  useRouter: () => ({ replace }),
}));
vi.mock("@/lib/practice-api", async original => ({
  ...(await original<typeof api>()),
  getPracticeAnalytics: vi.fn(),
}));
vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({ content }: { content: string }) => <div>{content}</div>,
}));
initI18n("en");
const report: api.PracticeAnalytics = {
  timezone: "UTC",
  days: 7,
  start_date: "2026-09-18",
  end_date: "2026-09-19",
  updated_at: 100,
  totals: { questions: 3, mistakes: 1, reviews: 2 },
  daily: [
    { date: "2026-09-18", questions: 3, mistakes: 0, reviews: 0 },
    { date: "2026-09-19", questions: 0, mistakes: 1, reviews: 2 },
  ],
  sources: [
    { source: "mastery_path", questions: 2, mistakes: 1, reviews: 2 },
    { source: "book", questions: 1, mistakes: 0, reviews: 0 },
  ],
};
beforeEach(() => {
  vi.clearAllMocks();
  query = "course=course-a&view=mistakes";
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    }
  );
  vi.mocked(api.getPracticeAnalytics).mockResolvedValue(report);
});

it("separates legacy code fences without changing code or inline literals", () => {
  expect(practiceMarkdown("题干？```python\nx = '<State>'\n```")).toBe(
    "题干？\n\n```python\nx = '<State>'\n```"
  );
  expect(practiceMarkdown("Read `state['messages']`.\n\n```python\nx=1\n```")).toBe(
    "Read `state['messages']`.\n\n```python\nx=1\n```"
  );
});

it("marks the pick and the right choice, by letter or by text, then says why", () => {
  const entry = {
    id: 1, question: "What does node_2 read?", question_type: "choice",
    options: { A: "The previous messages", B: "An empty list" }, correct_answer: "The previous messages", user_answer: "B",
    result: "incorrect", source: "mastery_path", explanation: "Fields are merged.", categories: [], created_at: 100, updated_at: 100,
  } as unknown as NotebookEntry;
  render(<QuestionAnswers entry={entry} />);
  expect(screen.getByText("The previous messages").closest("div.border")?.textContent).toContain("✓ Correct");
  expect(screen.getByText("An empty list").closest("div.border")?.textContent).toContain("✗ Your pick");
  expect(screen.getByText("Fields are merged.")).toBeVisible();
});

it("links back to where the question was met", () => {
  const entry = { id: 1, source: "mastery_path", session_id: "session-a", material_id: "path-a", categories: [] } as unknown as NotebookEntry;
  render(<QuestionOrigin entry={entry} />);
  expect(screen.getByRole("link", { name: "Original Session" })).toHaveAttribute("href", "/learning/mastery/path-a/sessions/session-a");
});

it("shows independent provenance without inventing an original-session link", () => {
  const entry = {
    id: 2,
    question: "Imported question",
    question_type: "short",
    options: {},
    correct_answer: "A",
    user_answer: "B",
    result: "incorrect",
    source: "import",
    origin_type: "external_import",
    origin_ref: "practice-import:receipt-1",
    session_id: "",
    session_title: "",
    material_title: "lesson.csv",
    categories: [],
    created_at: 100,
    updated_at: 100,
  } as unknown as NotebookEntry;
  render(<QuestionOrigin entry={entry} />);

  expect(screen.queryByRole("link", { name: "Original Session" })).not.toBeInTheDocument();
  expect(screen.getByText("lesson.csv")).toBeVisible();
});

it("keeps legacy Partner notebook entries readable without a synthetic chat link", () => {
  const entry = {
    id: 3,
    question: "A Partner question",
    question_type: "short",
    options: {},
    correct_answer: "A",
    user_answer: "B",
    result: "incorrect",
    source: "partner_chat",
    origin_type: "conversation",
    origin_ref: "partner-notebook:p1:admin",
    session_id: "partner-notebook:p1:admin",
    session_title: "Tutor (Partner)",
    categories: [],
    created_at: 100,
    updated_at: 100,
  } as unknown as NotebookEntry;
  render(<QuestionOrigin entry={entry} />);

  expect(screen.queryByRole("link", { name: "Tutor (Partner)" })).not.toBeInTheDocument();
  expect(screen.getByText("Tutor (Partner)")).toBeVisible();
});

it("switches metrics and charts without losing course scope and exposes exact daily values", async () => {
  const { rerender } = render(<PracticeInsights courseId="course-a" revision={0} />);
  await screen.findByText("Learning path");
  fireEvent.click(screen.getByRole("button", { name: /New mistakes/ }));
  expect(replace.mock.calls.at(-1)?.[0]).toContain(
    "course=course-a&view=mistakes&stats_metric=mistakes"
  );
  query += "&stats_metric=mistakes";
  rerender(<PracticeInsights courseId="course-a" revision={0} />);
  expect(screen.queryByText("Book")).not.toBeInTheDocument();
  expect(screen.getByText("100%")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Bar chart" }));
  expect(replace.mock.calls.at(-1)?.[0]).toContain("stats_chart=bars");
  await userEvent.click(screen.getByText("View daily data"));
  expect(within(screen.getByRole("table")).getByText("2026-09-18")).toBeVisible();
  expect(api.getPracticeAnalytics).toHaveBeenCalledWith("course-a", 30, undefined);
});

it("shows an error and permits retry instead of presenting failed data as zero", async () => {
  vi.mocked(api.getPracticeAnalytics).mockRejectedValueOnce(new Error("Offline"));
  render(<PracticeInsights courseId="course-a" revision={0} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("Learning path");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
