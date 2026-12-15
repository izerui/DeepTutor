import { render, screen } from "@testing-library/react";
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
