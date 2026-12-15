import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype book-read.html "随堂测验": choices sit two to a row on a wide page,
// and a question's difficulty reads as a word in the learner's language.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => ({ Easy: "简单" } as Record<string, string>)[key] ?? key }),
}));

import QuizBlock from "@/app/(workspace)/learning/books/components/blocks/QuizBlock";
import type { Block } from "@/lib/book-types";

it("lays the choices out two to a row and translates the difficulty", async () => {
  const block = {
    id: "q", type: "quiz", status: "ready", params: {}, payload: {
      questions: [{
        question_id: "q1", question: "What does it keep?", question_type: "choice", difficulty: "easy",
        options: { A: "Lines", B: "Angles", C: "Lengths", D: "Nothing" }, correct_answer: "A",
      }],
    },
  } as unknown as Block;
  render(<QuizBlock block={block} />);
  expect(screen.getByText("简单")).toBeTruthy();
  expect(screen.queryByText("easy")).toBeNull();
  const choices = (await screen.findByRole("button", { name: /Lines/ })).parentElement!;
  expect(choices.className).toContain("sm:grid-cols-2");
});

// Prototype book-read.html: "检查答案" once a choice is picked, and "问导师"
// takes the question to the page's tutor.
it("checks a picked choice and hands the question to the tutor", async () => {
  const onAskTutor = vi.fn();
  const block = {
    id: "q", type: "quiz", status: "ready", params: {}, payload: {
      questions: [{ question_id: "q1", question: "What does it keep?", question_type: "choice", options: { A: "Lines", B: "Angles" }, correct_answer: "A" }],
    },
  } as unknown as Block;
  render(<QuizBlock block={block} onAskTutor={onAskTutor} />);
  const check = screen.getByRole("button", { name: "Check answer" }) as HTMLButtonElement;
  expect(check.disabled).toBe(true);
  fireEvent.click(await screen.findByRole("button", { name: /Lines/ }));
  await waitFor(() => expect(check.disabled).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Ask the tutor" }));
  expect(onAskTutor).toHaveBeenCalledWith("What does it keep?");
});
