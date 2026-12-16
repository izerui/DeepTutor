import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Prototype learning.html "精通之路地图": one row per path — what it is and how
// far along, a trail of its knowledge points by module, the next one, and the
// ways in. With no path yet, a blank map invites drawing the first one.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
  }),
}));

const { teaching } = vi.hoisted(() => ({ teaching: { listAuthorTemplates: vi.fn() } }));
vi.mock("@/lib/teaching-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/teaching-api")>("@/lib/teaching-api")),
  ...teaching,
}));
// The publish dialog has its own tests; here it only has to open for the right path.
vi.mock("@/components/space/learning/PublishTemplateDialog", () => ({
  PublishTemplateDialog: ({ topic, template }: { topic: { path_id: string }; template?: { id: string } }) => (
    <div role="dialog" aria-label="Publish">{`${topic.path_id}:${template?.id}`}</div>
  ),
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

beforeEach(() => {
  teaching.listAuthorTemplates.mockReset();
  teaching.listAuthorTemplates.mockResolvedValue([]);
});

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

it("offers the author of a published path its report and an update (prototype learning.html author row)", async () => {
  const mine = topic("p1", "Limits", [[point("a1", "learning")]]);
  const draft = topic("p2", "Series", [[point("c1", "learning")]]);
  const joined = topic("p3", "Vectors", [[point("v1", "learning")]], {
    origin: { kind: "teacher_template", template_id: "t9", revision: 1, teacher_name: "wang", update_notice: null, materials_available: null },
  } as Partial<MasteryTopic>);
  const template = (id: string, path: string, revision: number) => ({
    id, owner_user_id: "me", owner_name: "me", is_owner: true, title: id, description: "", status: revision ? "published" : "draft",
    current_revision: revision, draft_path_id: path, draft_workspace_id: "", assigned_count: 0, materials_unavailable: [],
    created_at: 1, updated_at: 1,
  });
  teaching.listAuthorTemplates.mockResolvedValue([template("t1", "p1", 2), template("t2", "p2", 0)]);
  render(<MasteryMapSection topics={[mine, draft, joined]} />);
  const [first, second, third] = screen.getAllByTestId("mastery-map-row").map((row) => within(row));
  const report = await first.findByRole("link", { name: "Learning report" });
  expect(report.getAttribute("href")).toBe("/reports?kind=mastery_path&id=t1");
  fireEvent.click(first.getByRole("button", { name: "Publish update" }));
  expect(screen.getByRole("dialog", { name: "Publish" }).textContent).toBe("p1:t1");
  // Never published, or someone else's path one joined: the learner's ways in only.
  await waitFor(() => expect(teaching.listAuthorTemplates).toHaveBeenCalledTimes(1));
  for (const row of [second, third]) {
    expect(row.queryByRole("link", { name: "Learning report" })).toBeNull();
    expect(row.queryByRole("button", { name: "Publish update" })).toBeNull();
    expect(row.getByRole("link", { name: "Open the outline" })).toBeTruthy();
  }
  expect(first.getByRole("link", { name: "Open the outline" })).toBeTruthy();
});

it("keeps the map when the author's paths cannot be read", async () => {
  teaching.listAuthorTemplates.mockRejectedValue(new Error("offline"));
  render(<MasteryMapSection topics={[topic("p1", "Limits", [[point("a1", "learning")]])]} />);
  await waitFor(() => expect(teaching.listAuthorTemplates).toHaveBeenCalled());
  expect(screen.getByTestId("mastery-map-row")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Learning report" })).toBeNull();
});

it("holds the map's place while loading, and says it did not load with a retry (prototype learning.html)", () => {
  const { rerender } = render(<MasteryMapSection topics={[]} state="loading" />);
  const section = screen.getByRole("region", { name: "Mastery path map" });
  expect(within(section).getByText("Loading…")).toBeTruthy();
  expect(within(section).getAllByTestId("mastery-map-skeleton")).toHaveLength(2);
  expect(within(section).queryByText("The map is still a blank page")).toBeNull();

  const retry = vi.fn();
  rerender(<MasteryMapSection topics={[]} state="error" onRetry={retry} />);
  const banner = screen.getByRole("alert");
  expect(within(banner).getByText("The map did not load")).toBeTruthy();
  expect(within(banner).getByText("The network dropped or the service is briefly unavailable. Your progress is safe.")).toBeTruthy();
  expect(screen.queryByText("The map is still a blank page")).toBeNull();
  fireEvent.click(within(banner).getByRole("button", { name: "Retry" }));
  expect(retry).toHaveBeenCalledTimes(1);
});
