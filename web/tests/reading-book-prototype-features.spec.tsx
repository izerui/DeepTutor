import React from "react";
import { act, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookOpen, Crosshair, Download } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { initI18n } from "@/i18n/init";
import type { Block, Page } from "@/lib/book-types";

initI18n("en");

vi.mock("@/components/quiz/QuizViewer", () => ({
  default: ({ questions }: { questions: Array<{ question: string }> }) => (
    <ol data-testid="quiz-viewer">
      {questions.map((question) => (
        <li key={question.question}>{question.question}</li>
      ))}
    </ol>
  ),
}));

const { WorkspaceMenu } = await import(
  "@/components/reading/workspace/WorkspaceMenu"
);
const { PageQuizDialog } = await import(
  "@/components/reading/workspace/PageQuizDialog"
);
const { useReaderFollow } = await import("@/components/reading/reader-follow");
const { default: BookSidebar } = await import(
  "@/app/(workspace)/learning/books/components/BookSidebar"
);
const { chapterQuizCount, chapterSections } = await import(
  "@/app/(workspace)/learning/books/components/chapter-outline"
);

function block(id: string, type: Block["type"], extra: Partial<Block> = {}): Block {
  return {
    id,
    type,
    status: "ready",
    title: "",
    params: {},
    payload: {},
    ...extra,
  } as Block;
}

function page(id: string, extra: Partial<Page> = {}): Page {
  return {
    id,
    book_id: "b",
    chapter_id: id,
    title: `Chapter ${id}`,
    learning_objectives: [],
    content_type: "concept",
    status: "ready",
    order: 0,
    blocks: [],
    links: [],
    parent_page_id: "",
    error: "",
    created_at: 0,
    updated_at: 0,
    ...extra,
  } as Page;
}

describe("reading workspace ⋯ as a grid", () => {
  it("lays actions out as tiles and keeps settings as switches", async () => {
    const user = userEvent.setup();
    const exportFile = vi.fn();
    render(
      <WorkspaceMenu
        collection={[
          { key: "organize", icon: BookOpen, label: "Organize notes", onSelect: vi.fn() },
        ]}
        sections={{
          material: [
            { key: "export", icon: Download, label: "Export annotated file", onSelect: exportFile },
            {
              key: "follow",
              icon: Crosshair,
              label: "Follow the assistant",
              active: true,
              onSelect: vi.fn(),
            },
          ],
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "More" }));
    const menu = screen.getByRole("menu", { name: "More" });
    expect(within(menu).getByRole("menuitemcheckbox", { name: /Follow the assistant/ }))
      .toHaveAttribute("aria-checked", "true");
    await user.click(within(menu).getByRole("button", { name: "Export annotated file" }));
    expect(exportFile).toHaveBeenCalledOnce();
    // An action closes the menu; it has done its job.
    expect(screen.queryByRole("menu", { name: "More" })).not.toBeInTheDocument();
  });
});

describe("quiz on this page in a dialog", () => {
  const quizTurn = {
    role: "assistant" as const,
    content: "",
    capability: "deep_question",
    events: [
      {
        type: "content",
        turn_id: "turn-1",
        metadata: {
          call_kind: "quiz_question_emitted",
          question_index: 0,
          qa_pair: { question_id: "q_1", question: "What do roots avoid?", question_type: "written" },
        },
      },
    ],
  };

  it("waits for the quiz turn, then shows its questions", () => {
    const earlier = { role: "user" as const, content: "hello" };
    const { rerender } = render(
      <PageQuizDialog
        messages={[earlier] as never}
        since={1}
        isStreaming
        sessionId="s"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(/Writing questions/);

    rerender(
      <PageQuizDialog
        messages={[earlier, { role: "user", content: "Quiz me" }, quizTurn] as never}
        since={1}
        isStreaming
        sessionId="s"
        onClose={vi.fn()}
      />,
    );
    return screen.findByText("What do roots avoid?");
  });

  it("says so when the turn ends without questions", () => {
    render(
      <PageQuizDialog
        messages={[{ ...quizTurn, events: [] }] as never}
        since={0}
        isStreaming={false}
        sessionId="s"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/No questions came back/)).toBeInTheDocument();
  });
});

describe("follow the explanation", () => {
  it("is one preference shared by every switch", () => {
    localStorage.removeItem("dt.reader.autoJump");
    const first = renderHook(() => useReaderFollow());
    const second = renderHook(() => useReaderFollow());
    expect(first.result.current[0]).toBe(true);
    act(() => first.result.current[1](false));
    expect(second.result.current[0]).toBe(false);
    expect(localStorage.getItem("dt.reader.autoJump")).toBe("0");
    act(() => second.result.current[1]());
    expect(first.result.current[0]).toBe(true);
  });
});

describe("book chapter list", () => {
  const pages = [
    page("p1"),
    page("p2"),
    page("p3", { status: "error" }),
    page("p4", { status: "pending" }),
  ];

  it("names each chapter's state, nests the open chapter's parts and shows its progress", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    const target = document.createElement("div");
    target.id = "block-b2";
    target.scrollIntoView = scrollIntoView;
    document.body.appendChild(target);

    render(
      <BookSidebar
        book={null}
        onBackToLibrary={vi.fn()}
        pages={pages}
        selectedPageId="p2"
        visitedPageIds={["p1", "p2"]}
        sections={[
          { id: "b1", label: "What a linear map is" },
          { id: "b2", label: "Drag the four numbers" },
        ]}
        chapterProgress={{ percent: 40, quizDone: 1, quizTotal: 2 }}
      />,
    );

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Read");
    expect(within(rows[1]).getAllByText("Reading now")[0]).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Not generated")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /2\.2 Drag the four numbers/ }));
    expect(scrollIntoView).toHaveBeenCalled();

    expect(screen.getByText("40% read · quiz 1 / 2")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    target.remove();
  });

  it("lists titled parts and counts answered quiz questions", () => {
    const chapter = page("p1", {
      blocks: [
        block("t1", "text"),
        block("t2", "text", { title: "Why columns" }),
        block("i1", "interactive", { title: "Drag the four numbers" }),
        block("q1", "quiz", {
          payload: { questions: [{ question_id: "a" }, { question_id: "b" }] },
        }),
        block("h1", "figure", { status: "hidden" }),
      ],
    });
    const t = ((key: string) => key) as never;
    expect(chapterSections(chapter, t).map((row) => row.id)).toEqual(["t2", "i1", "q1"]);
    expect(
      chapterQuizCount(chapter, [
        { block_id: "q1", page_id: "p1", question_id: "a", user_answer: "x", is_correct: true, timestamp: 1 },
        { block_id: "q1", page_id: "p1", question_id: "a", user_answer: "y", is_correct: false, timestamp: 2 },
      ]),
    ).toEqual({ done: 1, total: 2 });
  });
});
