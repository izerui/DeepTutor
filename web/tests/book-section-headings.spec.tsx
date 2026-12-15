import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype book-read.html: a chapter's parts are named by their headings
// ("3.1 什么是线性变换") in the chapter list and in the page, never by the
// planner's internal role names.
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

import { chapterSections } from "@/app/(workspace)/learning/books/components/chapter-outline";
import SectionBlock from "@/app/(workspace)/learning/books/components/blocks/SectionBlock";
import type { Block, Page } from "@/lib/book-types";

const section = (id: string, payload: Record<string, unknown>, params: Record<string, unknown> = { role: "deep_dive" }) =>
  ({ id, type: "section", status: "ready", title: "", params, payload }) as unknown as Block;

it("names a section in the chapter list by its first heading, never by its role", () => {
  const page = {
    id: "pg", blocks: [
      section("a", { subsections: [{ heading: "What a linear map is", body: "…" }] }),
      section("b", {}),
    ],
  } as unknown as Page;
  const labels = chapterSections(page, ((key: string) => key) as never).map((row) => row.label);
  expect(labels).toEqual(["What a linear map is", "Section"]);
});

it("shows each subsection's heading above its text", () => {
  render(<SectionBlock block={section("a", { subsections: [{ heading: "What a linear map is", body: "It keeps lines straight." }] })} />);
  expect(screen.getByRole("heading", { name: "What a linear map is" })).toBeTruthy();
});
