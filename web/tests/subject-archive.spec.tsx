import { act, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SubjectOutline from "@/components/courses/subject/SubjectOutline";
import { SubjectReview } from "@/components/courses/subject/SubjectStageViews";
import type { CourseState } from "@/lib/courses-api";
import type { MasteryTopic } from "@/lib/learning-api";

vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/\{\{(\w+)\}\}/g, (_, name) => String(values?.[name] ?? "")),
    i18n: { language: "en" },
  }),
}));
vi.mock("@/lib/practice-api", () => ({ getPracticeQueue: vi.fn(async () => []) }));

const NOW = Date.now() / 1000;

function state(levelName = "Limits"): CourseState {
  return {
    course: { id: "c1", name: "Calculus", description: "Pass the exam", instructions: "", agent_notes: "" },
    resources: [],
    sessions: { active: 0 },
    question_bank: { due: 0, wrong: 0 },
    syllabus: null,
    outline: [
      {
        path_id: "p1",
        name: "Calculus path",
        confirmed_at: null,
        modules: [
          {
            id: "m1",
            name: "Unit 1",
            mastered: 1,
            total: 2,
            knowledge_points: [
              { id: "k1", name: levelName, ordinal: 1, status: "mastered", needs_reassessment: false, learner_override: false },
              { id: "k2", name: "Derivatives", ordinal: 2, status: "new", needs_reassessment: false, learner_override: false },
            ],
          },
        ],
        current: { kp_id: "k2", name: "Derivatives", ordinal: 2, module_id: "m1", module_name: "Unit 1" },
        totals: { mastered: 1, total: 2 },
        due_reviews: 1,
        due: [{ kp_id: "k1", name: levelName }],
        estimated_finish_at: null,
      },
    ],
  } as unknown as CourseState;
}

function topic(): MasteryTopic {
  return {
    path_id: "p1",
    pass_standard: "standard",
    learner_profile: { teaching_strategy: "teach_first", objective_strategies: { k2: "probe_first" } },
    review_settings: { desired_retention: 0.9, scope: "path", strategy: null },
    map: { modules: [{ id: "m1", name: "Unit 1", order: 0, knowledge_points: [{ id: "k1", type: "concept" }, { id: "k2", type: "concept" }] }] },
    reviews: [
      { knowledge_point_id: "k2", knowledge_point_name: "Derivatives", due: false, due_at: NOW + 5 * 86400, last_reviewed_at: NOW - 2 * 86400 },
      { knowledge_point_id: "k1", knowledge_point_name: "Limits", due: true, due_at: NOW - 60, last_reviewed_at: NOW - 4 * 86400 },
    ],
  } as unknown as MasteryTopic;
}

it("lists due levels first, then upcoming ones with their date and last review", async () => {
  render(<SubjectReview state={state()} courseId="c1" topics={{ p1: topic() }} />);
  await act(async () => {});
  const rows = screen.getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("Limits");
  expect(within(rows[0]).getByText("Due today")).toBeInTheDocument();
  expect(rows[0]).toHaveTextContent("last reviewed 4 days ago");
  expect(rows[1]).toHaveTextContent("Derivatives");
  expect(within(rows[1]).queryByText("Due today")).toBeNull();
  expect(screen.getByRole("link", { name: "Review 1 levels" })).toBeInTheDocument();
});

it("summarises teaching order, pass standard and review plan, and marks what the assistant changed", () => {
  const props = {
    courseId: "c1",
    onChanged: vi.fn(),
    onSaveGoal: vi.fn(async () => undefined),
    topics: { p1: topic() },
    strategies: [],
    onTopic: vi.fn(),
    onAskAssistant: vi.fn(),
    onEditLevels: vi.fn(),
    materials: null,
    conventions: null,
    syllabus: null,
    conversations: null,
  };
  const { rerender } = render(<SubjectOutline {...props} state={state()} assistantSettledAt={0} />);
  expect(screen.getByText("Level 2: Examples first, then explainclause separatorother levels: Explain first, then check")).toBeInTheDocument();
  expect(screen.getByText(/^Standard · /)).toBeInTheDocument();
  expect(screen.getByText("After a pass, reviews follow the forgetting curve: 3source list separator7source list separator14source list separator30 days")).toBeInTheDocument();
  expect(screen.queryByText("Just updated")).toBeNull();

  // The assistant's turn settles, then the outline reads differently.
  const settled = Date.now();
  rerender(<SubjectOutline {...props} state={state()} assistantSettledAt={settled} />);
  rerender(<SubjectOutline {...props} state={state("Limits and continuity")} assistantSettledAt={settled} />);
  const marks = screen.getAllByText("Just updated");
  expect(marks).toHaveLength(1);
  expect(marks[0].closest("details")).toHaveTextContent("Outline");
});
