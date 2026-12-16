import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Prototype market.html `.mk-card`: each card ends with its action (join, or
// continue once joined) and when it was listed.
const { api, t } = vi.hoisted(() => ({
  api: { joinItem: vi.fn() },
  t: (key: string, values?: Record<string, unknown>) =>
    key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/lib/catalog-api", async () => ({
  ...(await vi.importActual<typeof import("@/lib/catalog-api")>("@/lib/catalog-api")),
  ...api,
}));

import { ItemCard } from "@/components/catalog/ItemCard";
import type { CatalogEntry } from "@/lib/catalog-api";

const entry = (over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  kind: "course", id: "c1", owner_id: "author", status: "listed", title: "Derivatives", summary: "Ten minutes.",
  stages: [], subjects: [], difficulty: "", tags: [], approved_once: true, migrated: false, reason: "",
  submitted_at: null, listed_at: Date.now() / 1000 - 3 * 86400, updated_at: null, needs_classification: false,
  learners: 0, ...over,
} as CatalogEntry);
const nameOf = (id: string) => id;

beforeEach(() => api.joinItem.mockReset());

it("joins from the card, then offers to continue", async () => {
  api.joinItem.mockResolvedValue({ joined: "self" });
  render(<ItemCard entry={entry()} nameOf={nameOf} viewerId="me" />);
  expect(screen.getByText("Listed 3 days ago")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Join" }));
  await waitFor(() => expect(api.joinItem).toHaveBeenCalledWith("course", "c1"));
  const go = await screen.findByRole("link", { name: "Continue studying" });
  expect(go.getAttribute("href")).toBe("/tasks?course=c1");
  expect(screen.getByText("You joined")).toBeTruthy();
});

it("continues what one joined and offers nothing on one's own item", () => {
  const { unmount } = render(<ItemCard entry={entry({ joined: "self" })} nameOf={nameOf} viewerId="me" />);
  expect(screen.getByRole("link", { name: "Continue studying" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Join" })).toBeNull();
  unmount();
  render(<ItemCard entry={entry({ owner_id: "me" })} nameOf={nameOf} viewerId="me" />);
  expect(screen.queryByRole("button", { name: "Join" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Continue studying" })).toBeNull();
});

it("names the join action by what the item is (prototype catalog.js MK_ACT)", async () => {
  api.joinItem.mockResolvedValue({ joined: "self" });
  const cases: [CatalogEntry["kind"], string][] = [
    ["course", "Join"],
    ["practice_set", "Join practice set"],
    ["book", "Add to bookshelf"],
    ["knowledge_base", "Add to my materials"],
    ["mastery_path", "Use this path"],
  ];
  for (const [kind, label] of cases) {
    const { unmount } = render(<ItemCard entry={entry({ kind, id: `${kind}-1` })} nameOf={nameOf} viewerId="me" />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    await waitFor(() => expect(api.joinItem).toHaveBeenCalledWith(kind, `${kind}-1`));
    unmount();
  }
});
