import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const { catalog, router } = vi.hoisted(() => ({
  catalog: { joinItem: vi.fn(), getCatalogItem: vi.fn() },
  router: { push: vi.fn() },
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string, v?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_, n) => String(v?.[n] ?? "")) }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => '/', useRouter: () => router }));
vi.mock("@/lib/catalog-api", async () => ({ ...(await vi.importActual<object>("@/lib/catalog-api")), ...catalog }));

import { HomeMarket, type HomeMarketEntry } from "@/components/home/HomeMarket";

const item = (over: Partial<HomeMarketEntry>): HomeMarketEntry =>
  ({ kind: "course", id: "c1", title: "Calculus", author: "liu", author_role: "learner", summary: "Limits first", learners: 12, ...over });

beforeEach(() => {
  catalog.joinItem.mockReset();
  catalog.getCatalogItem.mockReset();
  router.push.mockReset();
});

it("stays on the home with a way into the market when nothing is new", () => {
  render(<HomeMarket items={[]} onJoined={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "New in the learning market" })).toBeTruthy();
  expect(screen.getByTestId("home-market-empty")).toBeTruthy();
  expect(screen.getAllByRole("link", { name: "Go to the learning market" })[0].getAttribute("href")).toBe("/market");
});

it("filters by the kinds that are present and searches in the market", () => {
  render(<HomeMarket items={[item({}), item({ kind: "book", id: "b1", title: "Linear algebra" })]} onJoined={vi.fn()} />);
  const tabs = screen.getByRole("tablist", { name: "Filter by kind" });
  expect(within(tabs).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["All", "Course", "Book"]);
  fireEvent.click(within(tabs).getByRole("tab", { name: "Book" }));
  expect(screen.queryByText("Calculus")).toBeNull();
  expect(screen.getByText("Linear algebra")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "Search courses, books and practice sets" }), { target: { value: "limit" } });
  fireEvent.submit(screen.getByRole("search"));
  expect(router.push).toHaveBeenCalledWith("/market?q=limit");
});

it("joins from the card, then starts learning where the item leads", async () => {
  const onJoined = vi.fn();
  catalog.joinItem.mockResolvedValue({ joined: "self" });
  catalog.getCatalogItem.mockResolvedValue({ study: { kind: "mastery_path", id: "m1", path_id: "p9" } });
  render(<HomeMarket items={[item({ kind: "mastery_path", id: "m1", title: "Derivatives" })]} onJoined={onJoined} />);
  const card = screen.getByTestId("home-market-card");
  expect(within(card).getByText("12 learners")).toBeTruthy();
  fireEvent.click(within(card).getByRole("button", { name: "Join" }));
  await waitFor(() => expect(catalog.joinItem).toHaveBeenCalledWith("mastery_path", "m1"));
  expect(onJoined).toHaveBeenCalled();
  fireEvent.click(await within(card).findByRole("button", { name: "Start learning" }));
  await waitFor(() => expect(router.push).toHaveBeenCalled());
  expect(router.push.mock.calls[0][0]).toContain("p9");
});
