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
