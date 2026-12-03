import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PracticeSession } from "@/components/learning/practice/PracticeSession";
import { PracticeImport } from "@/components/learning/practice/PracticeImport";
import { initI18n } from "@/i18n/init";
import * as api from "@/lib/practice-api";

vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({ content }: { content: string }) => <div>{content}</div>,
}));
vi.mock("@/lib/practice-api", async importOriginal => ({
  ...(await importOriginal<typeof api>()),
  getPracticeQuestion: vi.fn(),
  checkPracticeAnswer: vi.fn(),
  explainPracticeMistake: vi.fn(),
  savePracticeReview: vi.fn(),
  previewPracticeImport: vi.fn(),
  commitPracticeImport: vi.fn(),
  downloadPracticeTemplate: vi.fn(),
}));
initI18n("en");
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.getPracticeQuestion).mockResolvedValue({
    entry: {
      id: 8,
      session_id: "lesson",
      session_title: "Lesson",
      turn_id: "",
      question_id: "q1",
      difficulty: "",
      user_answer: "",
      source: "deep_question",
      material_id: "",
      material_title: "",
      section_id: "",
      section_title: "",
      score_trend: "new",
      is_correct: false,
      resolved: false,
      bookmarked: false,
      followup_session_id: "",
      created_at: 100,
      updated_at: 100,
      question: "Which ocean?",
      options: { A: "Pacific", B: "Atlantic" },
      correct_answer: "B",
      explanation: "Reference explanation",
      question_type: "single_choice",
    },
    state: { version: 2, review_count: 1, is_mistake: true, due_at: 100 },
  });
  vi.mocked(api.checkPracticeAnswer).mockResolvedValue({ correct: true });
  vi.mocked(api.explainPracticeMistake).mockResolvedValue({ reason: "", same_as_at: null });
  vi.mocked(api.savePracticeReview).mockResolvedValue({
    due_at: 200000,
    is_mistake: true,
    correct: true,
    rating: "good",
  });
});

it("hides reference answers, waits for the server, and only counts saved reviews", async () => {
  let finish!: (value: Awaited<ReturnType<typeof api.savePracticeReview>>) => void;
  vi.mocked(api.savePracticeReview).mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  await screen.findByText("Which ocean?");
  expect(screen.queryByText("Reference explanation")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  await screen.findByText("Reference explanation");
  expect(api.checkPracticeAnswer).toHaveBeenCalledWith(8, "B", undefined);
  fireEvent.click(screen.getByRole("button", { name: "Mastered · Next question" }));
  expect(screen.queryByText("Practice complete")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Mastered · Next question" })).toBeDisabled();
  await act(async () =>
    finish({ due_at: 200000, is_mistake: true, correct: true, rating: "good" }),
  );
  expect(await screen.findByText("Practice complete")).toBeInTheDocument();
  expect(api.savePracticeReview).toHaveBeenCalledWith(
    8,
    expect.objectContaining({ version: 2, answer: "B", rating: "good" }),
    undefined,
  );
});

it("keeps a failed save retryable with the same submission ID", async () => {
  vi.mocked(api.savePracticeReview).mockRejectedValueOnce(new Error("Network interrupted"));
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  fireEvent.click(await screen.findByRole("button", { name: "Mastered · Next question" }));
  await screen.findByText("Network interrupted");
  expect(screen.queryByText("Practice complete")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Mastered · Next question" }));
  await screen.findByText("Practice complete");
  expect(vi.mocked(api.savePracticeReview).mock.calls[0]).toEqual(
    vi.mocked(api.savePracticeReview).mock.calls[1],
  );
});

it("judges an answer written in one's own words by the learner, as a self report", async () => {
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Or write your working in your own words" }));
  expect(screen.queryByRole("radio", { name: "B Atlantic" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "The Atlantic, east of the Americas" } });
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  // Own words are compared with the reference by the learner: no automatic check.
  await screen.findByText("Reference explanation");
  expect(api.checkPracticeAnswer).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /^Mastered/ }));
  await screen.findByText("Practice complete");
  expect(api.savePracticeReview).toHaveBeenCalledWith(
    8,
    expect.objectContaining({ rating: "good", self_report: true, answer: "The Atlantic, east of the Americas" }),
    undefined,
  );
});

it("brings a skipped question back at the end of the round without saving it", async () => {
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  await screen.findByText("Which ocean?");
  fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
  await waitFor(() => expect(api.getPracticeQuestion).toHaveBeenCalledTimes(2));
  expect(screen.queryByText("Practice complete")).not.toBeInTheDocument();
  expect(api.savePracticeReview).not.toHaveBeenCalled();
});

it("does not resend a submission the server rejected", async () => {
  vi.mocked(api.savePracticeReview).mockRejectedValueOnce(
    new api.PracticeRequestError("Invalid rating", 422),
  );
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  fireEvent.click(await screen.findByRole("button", { name: "Mastered · Next question" }));
  await screen.findByText("Invalid rating");
  fireEvent.click(screen.getByRole("button", { name: "Mastered · Next question" }));
  await screen.findByText("Practice complete");
  const [first, second] = vi.mocked(api.savePracticeReview).mock.calls.map(call => call[1]);
  expect(second.request_id).not.toBe(first.request_id);
});

it("does not allow a success rating when the server marked the answer wrong", async () => {
  vi.mocked(api.checkPracticeAnswer).mockResolvedValue({ correct: false });
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "A Pacific" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  await screen.findByText("Not quite");
  expect(screen.queryByRole("button", { name: "Mastered · Next question" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Practice again this round" })).not.toBeDisabled();
});

it("requires reloading a stale question instead of retrying its old version", async () => {
  vi.mocked(api.savePracticeReview).mockRejectedValueOnce(
    new api.PracticeRequestError("Question changed", 409),
  );
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  fireEvent.click(await screen.findByRole("button", { name: "Mastered · Next question" }));
  fireEvent.click(await screen.findByRole("button", { name: "Reload question" }));
  await waitFor(() => expect(api.getPracticeQuestion).toHaveBeenCalledTimes(2));
  expect(screen.queryByText("Reference explanation")).not.toBeInTheDocument();
});

it("keeps forgotten questions in the round and removes only mastered questions", async () => {
  vi.mocked(api.checkPracticeAnswer).mockResolvedValueOnce({ correct: false });
  vi.mocked(api.savePracticeReview).mockResolvedValueOnce({ due_at: 200, is_mistake: true, correct: false, rating: "again" });
  render(<PracticeSession questions={[{ id: 8, content_workspace_id: "source-a" }]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "A Pacific" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  fireEvent.click(await screen.findByRole("button", { name: "Practice again this round" }));
  await waitFor(() => expect(api.getPracticeQuestion).toHaveBeenCalledTimes(2));
  expect(screen.getByText("1 remaining")).toBeInTheDocument();
  expect(screen.queryByText("Practice complete")).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  fireEvent.click(await screen.findByRole("button", { name: "Mastered · Next question" }));
  expect(await screen.findByText("Practice complete")).toBeInTheDocument();
  expect(api.savePracticeReview).toHaveBeenLastCalledWith(8, expect.objectContaining({ rating: "good" }), "source-a");
  expect(screen.getByText("0 remaining")).toBeInTheDocument();
});

it("loads and saves equal question IDs in their own workspaces", async () => {
  render(<PracticeSession questions={[{ id: 8, content_workspace_id: "" }, { id: 8, content_workspace_id: "other" }]} onClose={vi.fn()} />);
  const master = async () => {
    fireEvent.click(await screen.findByRole("radio", { name: "B Atlantic" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
    const mastered = await screen.findByRole("button", { name: "Mastered · Next question" });
    // The save resolves right after the click; keep its state updates inside act.
    await act(async () => {
      fireEvent.click(mastered);
    });
  };
  await master();
  await waitFor(() => expect(api.getPracticeQuestion).toHaveBeenLastCalledWith(8, "other"));
  await master();
  await screen.findByText("Practice complete");
  expect(vi.mocked(api.savePracticeReview).mock.calls.map(call => call[2])).toEqual(["", "other"]);
});

it("previews import errors without committing any rows", async () => {
  vi.mocked(api.previewPracticeImport).mockResolvedValue({
    token: null,
    total: 2,
    valid: 1,
    errors: [{ row: 3, message: "Answer is required" }],
    samples: [],
  });
  render(<PracticeImport onClose={vi.fn()} onImported={vi.fn()} initialTarget="bank" />);
  fireEvent.change(screen.getByLabelText(/Choose a question file/), {
    target: { files: [new File(["q,a"], "questions.csv")] },
  });
  expect(await screen.findByText(/Answer is required/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Confirm import" })).toBeDisabled();
  expect(api.commitPracticeImport).not.toHaveBeenCalled();
});

it("keeps a successful preview available when import saving fails", async () => {
  vi.mocked(api.previewPracticeImport).mockResolvedValue({
    token: "a".repeat(32),
    total: 1,
    valid: 1,
    errors: [],
    samples: [],
  });
  vi.mocked(api.commitPracticeImport)
    .mockRejectedValueOnce(new Error("Save unavailable"))
    .mockResolvedValueOnce({ created: 1, duplicates: 0 });
  const onImported = vi.fn();
  render(<PracticeImport onClose={vi.fn()} onImported={onImported} initialTarget="mistakes" />);
  fireEvent.change(screen.getByLabelText(/Choose a question file/), {
    target: { files: [new File(["q,a"], "questions.csv")] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Confirm import" }));
  await screen.findByText("Save unavailable");
  expect(onImported).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirm import" }));
  await waitFor(() => expect(onImported).toHaveBeenCalledOnce());
  expect(api.previewPracticeImport).toHaveBeenCalledWith(expect.any(File), "mistakes", "");
});

it("shows the earlier answer and AI judgment after revealing, and when the saved question returns", async () => {
  const base = await api.getPracticeQuestion(8);
  vi.mocked(api.getPracticeQuestion).mockResolvedValue({
    ...base,
    entry: {
      ...base.entry,
      ai_judgment: "Mixed up the two oceans.",
      practice: { is_mistake: true, due_at: 100, review_count: 1, last_answer: "A", last_rating: "again" },
    },
  });
  vi.mocked(api.checkPracticeAnswer).mockResolvedValue({ correct: true });
  render(<PracticeSession ids={[8, 8]} onClose={vi.fn()} />);
  await screen.findByText("Which ocean?");
  expect(screen.queryByText("Mixed up the two oceans.")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "B Atlantic" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  expect(await screen.findByText("Mixed up the two oceans.")).toBeInTheDocument();
  expect(screen.getByText("Your last answer：")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Mastered · Next question" }));
  expect(
    await screen.findByText(`Saved · Next review: ${new Date(200000 * 1000).toLocaleDateString()}`),
  ).toHaveAttribute("role", "status");
});

it("explains a wrong answer in one sentence and saves it with the review it belongs to", async () => {
  const base = await api.getPracticeQuestion(8);
  vi.mocked(api.getPracticeQuestion).mockResolvedValue({
    ...base,
    entry: { ...base.entry, ai_judgment: "Mixed up the two oceans." },
  });
  vi.mocked(api.checkPracticeAnswer).mockResolvedValue({ correct: false });
  let answer!: (value: api.PracticeMistakeReason) => void;
  vi.mocked(api.explainPracticeMistake).mockReturnValue(new Promise(resolve => (answer = resolve)));
  vi.mocked(api.savePracticeReview).mockResolvedValue({ due_at: 200, is_mistake: true, correct: false, rating: "again" });
  const earlier = new Date(2026, 10, 20, 12).getTime() / 1000;
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "A Pacific" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  expect(await screen.findByText("Working out what went wrong this time…")).toBeInTheDocument();
  // The original attempt's judgment stands until a reason for this answer arrives.
  expect(screen.getByText("Mixed up the two oceans.")).toBeInTheDocument();
  await act(async () => answer({ reason: "Picked the larger ocean, not the one asked", same_as_at: earlier }));
  expect(
    await screen.findByText(
      "What went wrong this time: Picked the larger ocean, not the one asked. Same kind of mistake as on November 20.",
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText("Mixed up the two oceans.")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Practice later" }));
  await waitFor(() => expect(api.savePracticeReview).toHaveBeenCalledOnce());
  const [, explained] = vi.mocked(api.explainPracticeMistake).mock.calls[0];
  // The reason was asked for under the request ID the review is then saved with.
  expect(vi.mocked(api.savePracticeReview).mock.calls[0][1]).toEqual(
    expect.objectContaining({ request_id: explained.request_id, rating: "again", answer: "A" }),
  );
  expect(explained.answer).toBe("A");
});

it("shows no reason line when none could be written", async () => {
  vi.mocked(api.checkPracticeAnswer).mockResolvedValue({ correct: false });
  vi.mocked(api.explainPracticeMistake).mockRejectedValue(new Error("model down"));
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("radio", { name: "A Pacific" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  await screen.findByText("Not quite");
  await waitFor(() =>
    expect(screen.queryByText("Working out what went wrong this time…")).not.toBeInTheDocument(),
  );
  expect(screen.queryByText(/What went wrong this time/)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Practice again this round" })).not.toBeDisabled();
});

it("asks for a reason after a self-assessed answer is saved as needing practice", async () => {
  vi.mocked(api.savePracticeReview).mockResolvedValue({ due_at: 200, is_mistake: true, correct: null, rating: "again" });
  render(<PracticeSession ids={[8]} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Or write your working in your own words" }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "The Pacific" } });
  fireEvent.click(screen.getByRole("button", { name: "Submit and see the answer" }));
  expect(api.explainPracticeMistake).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Again Practice again this round" }));
  await waitFor(() => expect(api.explainPracticeMistake).toHaveBeenCalledOnce());
  const saved = vi.mocked(api.savePracticeReview).mock.calls[0][1];
  expect(vi.mocked(api.explainPracticeMistake).mock.calls[0][1]).toEqual({
    request_id: saved.request_id,
    answer: "The Pacific",
  });
});
