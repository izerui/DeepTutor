import { expect, it } from "vitest";

// Prototype book-read.html and information-architecture.md "问和读": on a
// desktop the page's tutor sits beside the text from the start; narrower
// screens open it from the floating button.
import { tutorStartsOpen } from "@/app/(workspace)/learning/books/components/tutor-dock";

const screenOf = (width: number) => ({
  matchMedia: (query: string) => ({ matches: query === "(min-width: 1280px)" && width >= 1280 }),
}) as unknown as Window;

it("opens the tutor beside the page from 1280px wide", () => {
  expect(tutorStartsOpen(screenOf(1440))).toBe(true);
  expect(tutorStartsOpen(screenOf(1280))).toBe(true);
});

it("keeps it behind the button on narrower screens", () => {
  expect(tutorStartsOpen(screenOf(1024))).toBe(false);
  expect(tutorStartsOpen(screenOf(375))).toBe(false);
});

// The floating button clears the chapter footer, and only rises when there is one.
it("lifts the tutor button above the chapter footer only when the page has one", async () => {
  const { tutorButtonLift } = await import("@/app/(workspace)/learning/books/components/tutor-dock");
  expect(tutorButtonLift({ previous: null, next: { id: "b" } })).toBe("bottom-24");
  expect(tutorButtonLift({ previous: { id: "a" }, next: null })).toBe("bottom-24");
  expect(tutorButtonLift({ previous: null, next: null })).toBe("bottom-4");
});
