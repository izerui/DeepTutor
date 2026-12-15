import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype learning.html "精通之路地图": one row per path — what it is and how
// far along, a trail of its knowledge points by module, the next one, and the
// ways in. With no path yet, a blank map invites drawing the first one.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
  }),
}));

import { MasteryMapSection } from "@/components/learning/MasteryMapSection";
import type { MasteryTopic } from "@/lib/learning-api";

const point = (id: string, status: "new" | "learning" | "mastered", extra: Record<string, unknown> = {}) => ({
  id, name: `Point ${id}`, type: "", prerequisite_ids: [], topic_source_ids: [], status, mastery: 0,
  mastery_source: "system", override_note: "", ...extra,
});
const topic = (id: string, name: string, points: ReturnType<typeof point>[][], extra: Partial<MasteryTopic> = {}) => ({
  path_id: id, name, content_workspace_id: "",
  metadata: { status: "active", description: "From the textbook", goal: "" },
  next: { knowledge_point_name: "Point b2" },
  reviews: [],
  updated_at: 1,
  map: {
    name, complete: points.flat().every((p) => p.status === "mastered"), due_reviews: 0,
    counts: {
      mastered: points.flat().filter((p) => p.status === "mastered").length,
      learning: points.flat().filter((p) => p.status === "learning").length,
      new: points.flat().filter((p) => p.status === "new").length,
      total: points.flat().length,
    },
    modules: points.map((kps, i) => ({ id: `m${i}`, name: `Module ${i}`, objective: "", order: i, mastered: 0, total: kps.length, knowledge_points: kps })),
  },
  ...extra,
}) as unknown as MasteryTopic;

it("draws each path as a trail of its points with the next one and the ways in", () => {
  const limits = topic("p1", "Limits", [
    [point("a1", "mastered"), point("a2", "mastered", { mastery_source: "learner" })],
    [point("b1", "learning"), point("b2", "new", { needs_reassessment: true }), point("b3", "new")],
  ]);
  (limits.map as { due_reviews: number }).due_reviews = 2;
  const done = topic("p2", "Series", [[point("c1", "mastered")]]);
  render(<MasteryMapSection topics={[limits, done]} />);

  const section = screen.getByRole("region", { name: "Mastery path map" });
  expect(within(section).getByText("2 topics · 3 / 6 knowledge points mastered")).toBeTruthy();
  const rows = within(section).getAllByTestId("mastery-map-row");
  const first = within(rows[0]);
  expect(first.getByText("Limits")).toBeTruthy();
  expect(first.getByText("Mastered 2/5")).toBeTruthy();
  expect(first.getByText("Learning 1")).toBeTruthy();
  expect(first.getByText("Needs reassessment 1")).toBeTruthy();
  expect(first.getByText("2 due")).toBeTruthy();
  const trail = first.getByRole("list", { name: "Knowledge points of Limits" });
  expect(within(trail).getAllByRole("listitem").map((li) => li.getAttribute("data-state"))).toEqual(["ok", "mark", "cur", "re", "todo"]);
  expect(first.getByText("Point b2", { selector: "b" })).toBeTruthy();
  expect(first.getByRole("link", { name: "Keep going" })).toBeTruthy();
  expect(first.getByRole("link", { name: "Start review" })).toBeTruthy();
  expect(within(rows[1]).getByText("All mastered")).toBeTruthy();
});

it("invites drawing the first map when there is no path", () => {
  render(<MasteryMapSection topics={[]} />);
  expect(screen.getByText("The map is still a blank page")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Draw the first map" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Find a ready-made one in the market" }).getAttribute("href")).toContain("/market");
});
