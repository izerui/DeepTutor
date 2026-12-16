import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype book-read.html "动画讲解" (variant A, chosen 2026-12-16): no outer
// card, a 16:9 player on the soft ground with a 12px corner, a small plain
// caption under it, then the animation's key points as a list.
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

import AnimationBlock from "@/app/(workspace)/learning/books/components/blocks/AnimationBlock";
import type { Block } from "@/lib/book-types";

const block = {
  id: "a", type: "animation", status: "ready", params: {}, payload: {
    video_url: "/api/outputs/clip.mp4", summary: "Shear: a square becomes a parallelogram.",
    key_points: ["The bottom edge stays put", "The area does not change"],
  },
} as unknown as Block;

it("plays on the soft ground without an outer card", () => {
  const { container } = render(<AnimationBlock block={block} />);
  const figure = container.querySelector("figure")!;
  expect(figure.className).not.toContain("border");
  expect(figure.className).not.toContain("shadow");
  const box = container.querySelector("video")!.parentElement!;
  expect(box.className).toContain("bg-[var(--surface-subtle)]");
  expect(box.className).toContain("rounded-lg");
});

it("lists the key points under a small plain caption", () => {
  render(<AnimationBlock block={block} />);
  const items = screen.getAllByRole("listitem").map((li) => li.textContent);
  expect(items).toEqual(["The bottom edge stays put", "The area does not change"]);
  const caption = screen.getByText("Shear: a square becomes a parallelogram.").closest("figcaption")!;
  expect(caption.className).toContain("!text-[12px]");
});

// Prototype: the chapter list names the animation by what it shows
// ("动画 3-1　剪切变换…"), not by its learning goal.
it("names the animation in the chapter list by its summary", async () => {
  const { shortLabel } = await import("@/app/(workspace)/learning/books/components/PageOutlineNav");
  const named = { ...block, payload: { ...block.payload, description: "Linear maps" } } as Block;
  expect(shortLabel(named, "Animation")).toBe("Shear: a square becomes…");
});
