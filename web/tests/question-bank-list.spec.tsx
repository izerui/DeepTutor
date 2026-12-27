import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// The mistake book's lists (prototype mistakes.html): a table, the chosen question beside it, batch actions.
const h = vi.hoisted(() => ({
  list: vi.fn(), update: vi.fn(), remove: vi.fn(), stats: vi.fn(), push: vi.fn(),
  fromBank: vi.fn(), createSet: vi.fn(), updateSet: vi.fn(), similar: vi.fn(),
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push }), usePathname: () => "/learning/practice", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/common/MarkdownRenderer", () => ({ default: ({ content }: { content: string }) => <span>{content}</span> }));
vi.mock("@/components/learning/practice/QuestionInsight", () => ({ QuestionInsight: ({ id }: { id: number }) => <p>history of {id}</p> }));
vi.mock("@/components/learning/practice/PracticeSession", () => ({ PracticeSession: ({ ids, onClose }: { ids: number[]; onClose: () => void }) => <button onClick={onClose}>answering {ids.join()}</button> }));
vi.mock("@/lib/notebook-api", async (original) => ({
  ...(await original<typeof import("@/lib/notebook-api")>()), listNotebookEntries: h.list, updateNotebookEntry: h.update, deleteNotebookEntry: h.remove,
  getQuestionBankStats: h.stats, listCategories: vi.fn(async () => [{ id: 5, name: "Limits", entry_count: 2 }]), listQuestionBankMaterials: vi.fn(async () => []),
}));
vi.mock("@/lib/practice-sets-api", () => ({ questionsFromBank: h.fromBank, createSet: h.createSet, updateSet: h.updateSet }));
vi.mock("@/lib/workbench-api", () => ({ similarQuestions: h.similar }));

import QuestionBankSection from "@/components/space/question-bank/QuestionBankSection";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

const entry = (id: number, over: object = {}) => ({
  id, question: `Question ${id}`, question_type: "short", options: {}, correct_answer: "1", explanation: "Because.", user_answer: `mine ${id}`, result: "incorrect",
  source: "practice_set", material_title: "Paper", session_id: "", resolved: false, bookmarked: false, categories: [], created_at: 1, updated_at: 1, knowledge_point_name: "Two limits",
  practice: { is_mistake: true, due_at: 1, review_count: 0, wrong_count: id, last_answer: "" }, ...over,
});
const OPEN = { kind: "unresolved" } as const;

beforeEach(() => {
  for (const mock of [h.list, h.update, h.remove, h.stats, h.push, h.fromBank, h.createSet, h.updateSet, h.similar]) mock.mockReset();
  h.list.mockResolvedValue({ items: [entry(1), entry(2), entry(3)], total: 3 });
  h.stats.mockResolvedValue({ total: 3, wrong: 3, unresolved: 3, bookmarked: 0, uncategorized: 3 });
  h.update.mockResolvedValue({});
});
const show = async (props: Partial<Parameters<typeof QuestionBankSection>[0]> = {}) => {
  const onPractice = vi.fn();
  render(<QuestionBankSection header={<h1>Mistake book</h1>} initialScope={OPEN} onPractice={onPractice} {...props} />);
  await screen.findAllByTestId("question-row");
  await act(async () => {});
  return onPractice;
};

it("lists what went wrong, how often and when it returns; the first question is beside it with its answer folded", async () => {
  await show();
  const row = screen.getAllByTestId("question-row")[1];
  expect(row).toHaveTextContent("Question 2");
  expect(row).toHaveTextContent("Two limits");
  expect(row).toHaveTextContent("mine 2");
  expect(row).toHaveTextContent("Today");
  const detail = screen.getByTestId("question-detail");
  expect(within(detail).getByText("history of 1")).toBeTruthy();
  expect(within(detail).getByText("Because.").closest("details")?.open).toBe(false);
  fireEvent.click(row);
  expect(within(screen.getByTestId("question-detail")).getByText("history of 2")).toBeTruthy();
});

it("answers a question beside the list and reads the list again afterwards", async () => {
  await show();
  fireEvent.click(screen.getByRole("button", { name: "Do it once now" }));
  // The answer stays out of sight while one is answering.
  expect(screen.queryByText("Because.")).toBeNull();
  const reads = h.list.mock.calls.length;
  fireEvent.click(screen.getByRole("button", { name: "answering 1" }));
  await waitFor(() => expect(h.list.mock.calls.length).toBeGreaterThan(reads));
  expect(screen.getByText("history of 1")).toBeTruthy();
});

it("stays with open mistakes inside a tag, and searches on the server", async () => {
  await show({ courseId: "c1" });
  expect(h.list).toHaveBeenLastCalledWith(expect.objectContaining({ is_correct: false, resolved: false, course_id: "c1" }));
  fireEvent.change(await screen.findByRole("combobox", { name: "Tag" }), { target: { value: "5" } });
  await waitFor(() => expect(h.list).toHaveBeenLastCalledWith(expect.objectContaining({ category_id: 5, is_correct: false, resolved: false })));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "limit" } });
  await waitFor(() => expect(h.list).toHaveBeenLastCalledWith(expect.objectContaining({ search: "limit" })), { timeout: 2000 });
});

it("makes a practice set of the ticked questions and offers to open it", async () => {
  h.fromBank.mockResolvedValue([{ question_id: "a" }, { question_id: "b" }]);
  h.createSet.mockResolvedValue({ id: "s9", title: "My paper" });
  h.updateSet.mockResolvedValue({});
  const toasts: Notification[] = [];
  const stop = subscribeNotifications((toast) => toasts.push(toast));
  await show();
  const ticks = screen.getAllByRole("checkbox", { name: "Select this row" });
  fireEvent.click(ticks[0]);
  fireEvent.click(ticks[2]);
  fireEvent.click(screen.getByRole("button", { name: "Make a practice set" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "My paper" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Make it" }));
  await waitFor(() => expect(h.updateSet).toHaveBeenCalledWith("s9", { questions: [{ question_id: "a" }, { question_id: "b" }] }));
  expect(h.fromBank).toHaveBeenCalledWith([1, 3]);
  await waitFor(() => expect(toasts[0]?.message).toBe("“My paper” is ready, 2 questions"));
  toasts[0].action?.run();
  expect(h.push).toHaveBeenCalledWith("/practice-sets?set=s9");
  expect(screen.queryByRole("region", { name: "Selected rows" })).toBeNull();
  stop();
});

it("creates nothing when the questions cannot be read", async () => {
  h.fromBank.mockRejectedValue(new Error("One of them is gone."));
  await show();
  fireEvent.click(screen.getAllByRole("checkbox", { name: "Select this row" })[0]);
  fireEvent.click(screen.getByRole("button", { name: "Make a practice set" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Make it" }));
  expect((await within(screen.getByRole("dialog")).findByRole("alert")).textContent).toBe("One of them is gone.");
  expect(h.createSet).not.toHaveBeenCalled();
});

it("practises the ticked ones, or new questions like them", async () => {
  h.similar.mockResolvedValue({ entry_ids: [11, 12] });
  const onPractice = await show();
  fireEvent.click(screen.getAllByRole("checkbox", { name: "Select this row" })[1]);
  fireEvent.click(screen.getByRole("button", { name: "Practise them" }));
  expect(onPractice).toHaveBeenLastCalledWith([2]);
  fireEvent.click(screen.getByRole("button", { name: "New questions like these" }));
  await waitFor(() => expect(onPractice).toHaveBeenLastCalledWith([11, 12]));
  expect(h.similar).toHaveBeenCalledWith([2], 5, "en");
});

it("marks a question learned with a way back, and asks before deleting", async () => {
  const toasts: Notification[] = [];
  const stop = subscribeNotifications((toast) => toasts.push(toast));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  await show();
  const pick = (name: string) => {
    fireEvent.click(within(screen.getByTestId("question-detail")).getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name }));
  };
  pick("Mark Resolved");
  await waitFor(() => expect(h.update).toHaveBeenCalledWith(1, { resolved: true }));
  await waitFor(() => expect(toasts[0]?.message).toBe("Marked as learned"));
  await act(async () => toasts[0].action?.run());
  await waitFor(() => expect(h.update).toHaveBeenLastCalledWith(1, { resolved: false }));
  pick("Delete");
  await waitFor(() => expect(confirm).toHaveBeenCalled());
  expect(h.remove).not.toHaveBeenCalled();
  confirm.mockRestore();
  stop();
});
