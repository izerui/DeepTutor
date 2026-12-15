import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype book-read.html figure: no card around it, a centred drawing of a
// readable width, and a short centred caption under it.
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/visualize/VisualizationViewer", () => ({ default: () => <div data-testid="viewer" /> }));

import FigureBlock from "@/app/(workspace)/learning/books/components/blocks/FigureBlock";
import type { Block } from "@/lib/book-types";

it("centres a figure without a card and captions it underneath", async () => {
  const block = {
    id: "f", type: "figure", status: "ready", params: {},
    payload: { render_type: "svg", code: { language: "svg", content: "<svg/>" }, description: "A sheared square" },
  } as unknown as Block;
  const { container } = render(<FigureBlock block={block} />);
  const figure = container.querySelector("figure")!;
  expect(figure.className).not.toContain("border");
  expect(screen.getByTestId("viewer").parentElement!.className).toContain("max-w-[560px]");
  expect((await screen.findByText("A sheared square")).closest("figcaption")!.className).toContain("text-center");
});

import InteractiveBlock from "@/app/(workspace)/learning/books/components/blocks/InteractiveBlock";
import { chapterSections } from "@/app/(workspace)/learning/books/components/chapter-outline";
import type { Page } from "@/lib/book-types";

it("shows an interactive part without a card, its note in small type", async () => {
  const block = {
    id: "i", type: "interactive", status: "ready", params: {},
    payload: { render_type: "html", code: { language: "html", content: "<p/>" }, description: "Drag the four numbers" },
  } as unknown as Block;
  const { container } = render(<InteractiveBlock block={block} />);
  expect(container.querySelector("figure")!.className).not.toContain("border");
  const note = (await screen.findByText("Drag the four numbers")).closest("figcaption")!;
  expect(note.className).toContain("text-[12px]");
  // The book page sets its text in the bold serif; a note stays small and plain.
  expect(note.innerHTML).toContain("!font-normal");
});

it("names a figure or an interactive part in the chapter list by what it shows", () => {
  const page = {
    id: "pg", blocks: [
      { id: "f", type: "figure", status: "ready", title: "", params: { variant: "illustration" }, payload: { description: "A sheared square, its area unchanged. More detail follows here." } },
      { id: "i", type: "interactive", status: "ready", title: "", params: {}, payload: { description: "拖一拖：矩阵的四个数如何把单位正方形变成平行四边形（向量）。" } },
    ],
  } as unknown as Page;
  expect(chapterSections(page, ((key: string) => key) as never).map((row) => row.label)).toEqual([
    "A sheared square",
    "拖一拖：矩阵的四个数如何把单位正方形变成平行四…",
  ]);
});
