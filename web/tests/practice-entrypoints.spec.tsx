import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import SpaceQuestionsPage from "@/app/(utility)/space/questions/page";
import { initI18n } from "@/i18n/init";
import * as api from "@/lib/practice-api";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useSearchParams: () => new URLSearchParams("course=course-a&workspace=work-a&view=mistakes"),
  useRouter: () => ({ replace }),
}));
vi.mock("@/components/space/question-bank", () => ({
  QuestionBankSection: ({
    header,
    initialScope,
    courseId,
    onPractice,
  }: {
    header: React.ReactNode;
    initialScope?: { kind: string };
    courseId?: string;
    onPractice?: (ids: number[]) => void;
  }) => (
    <div>
      {header}
      {initialScope?.kind === "unresolved" ? "Stored mistakes" : "Stored questions"} <i>{courseId}</i>
      {onPractice && <button onClick={() => onPractice([1])}>Practice this page</button>}
    </div>
  ),
}));
vi.mock("@/lib/practice-api", async original => ({
  ...(await original<typeof api>()),
  getPracticeSummary: vi.fn(),
  getPracticeQuestion: vi.fn(),
  getPracticeAnalytics: vi.fn(),
}));
initI18n("en");
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    }
  );
  vi.mocked(api.getPracticeSummary).mockResolvedValue({
    total: 67,
    mistakes: 42,
    due: 38,
    overdue: 38,
    reviewed_today: 4,
    next_due_at: null,
    day_end: 100,
    timezone: "UTC",
  });
  vi.mocked(api.getPracticeAnalytics).mockResolvedValue({
    timezone: "UTC",
    days: 30,
    start_date: "2026-09-19",
    end_date: "2026-09-19",
    updated_at: 100,
    totals: { questions: 2, mistakes: 1, reviews: 4 },
    daily: [{ date: "2026-09-19", questions: 2, mistakes: 1, reviews: 4 }],
    sources: [],
  });
});

it("keeps the question bank on its own route: its two lists and imports, without reviews or statistics", async () => {
  render(<SpaceQuestionsPage />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Question Bank");
  const tabs = within(screen.getByRole("tablist", { name: "Question Bank" }));
  // Older links name the list with ``?view=``.
  expect(await tabs.findByRole("tab", { name: /Not right yet\s*42/ })).toHaveAttribute("aria-selected", "true");
  expect(tabs.getAllByRole("tab")).toHaveLength(2);
  expect(screen.getByText(/Stored mistakes/)).toBeVisible();
  expect(screen.getByText("course-a")).toBeVisible();
  expect(api.getPracticeAnalytics).not.toHaveBeenCalled();
  expect(api.getPracticeSummary).toHaveBeenCalledWith("course-a", undefined);
  fireEvent.click(tabs.getByRole("tab", { name: /All questions\s*67/ }));
  expect(replace).toHaveBeenLastCalledWith("/space/questions?course=course-a&workspace=work-a", { scroll: false });
  fireEvent.click(screen.getByRole("button", { name: "Import questions" }));
  expect(screen.getByRole("combobox", { name: "Import into" })).toHaveValue("mistakes");
  expect(screen.getByLabelText(/Choose a question file/)).toBeVisible();
});

it("starts manual practice from the collection and returns to the same course and mistakes view", async () => {
  vi.mocked(api.getPracticeQuestion).mockResolvedValue({
    entry: {
      id: 1, session_id: "lesson", session_title: "Lesson", turn_id: "", question_id: "q1",
      question: "Which ocean?", question_type: "single_choice", options: { A: "Pacific", B: "Atlantic" },
      correct_answer: "B", explanation: "Reference explanation", difficulty: "", user_answer: "",
      source: "deep_question", material_id: "", material_title: "", section_id: "", section_title: "",
      score_trend: "new", is_correct: false, resolved: false, bookmarked: false, followup_session_id: "", created_at: 1, updated_at: 1,
    },
    state: { version: 2, review_count: 1, is_mistake: true, due_at: 100 },
  });
  render(<SpaceQuestionsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Practice this page" }));
  expect(await screen.findByRole("button", { name: "Back to the list" })).toBeVisible();
  expect(api.getPracticeQuestion).toHaveBeenCalledWith(1, undefined);
  expect(screen.queryByText(/Stored mistakes/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Back to the list" }));
  expect(await screen.findByText(/Stored mistakes/)).toBeVisible();
  expect(replace).not.toHaveBeenCalled();
  expect(api.getPracticeSummary).toHaveBeenLastCalledWith("course-a", undefined);
});
