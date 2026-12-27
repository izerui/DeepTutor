import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// 资料库 · 资料 (prototype library.html): how far each was read, a look inside, reading in one click, batch actions.
const h = vi.hoisted(() => ({
  library: vi.fn(), push: vi.fn(), replace: vi.fn(), create: vi.fn(), activate: vi.fn(), add: vi.fn(), remove: vi.fn(), fetch: vi.fn(),
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
const router = { push: h.push, replace: h.replace };
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/learning/reading/materials", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, enabled: true, loading: false }) }));
vi.mock("@/hooks/useChatWorkspaces", () => ({ useChatWorkspaces: () => ({ workspaces: [], error: "" }) }));
vi.mock("@/lib/learning-library", async (original) => ({ ...(await original<typeof import("@/lib/learning-library")>()), learningLibrary: h.library }));
vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), apiFetch: h.fetch }));
vi.mock("@/lib/reading-workspace-api", async (original) => ({
  ...(await original<typeof import("@/lib/reading-workspace-api")>()), createReadingWorkspace: h.create, activateReadingMaterial: h.activate, addReadingWorkspaceMaterial: h.add, deleteReadingMaterial: h.remove,
}));
vi.mock("@/components/reading/library/AddMaterialsDialog", () => ({ AddMaterialsDialog: () => <p>upload</p> }));

import BatchHost from "@/components/common/BatchHost";
import { MaterialLibraryPage } from "@/components/reading/library/MaterialLibrary";

const material = (id: string, over: object = {}) => ({
  material_id: id, content_id: id, filename: `${id}.pdf`, title: `Book ${id}`, source_kind: "file", source_url: "", mime: "", render_mode: "pdf", cover_url: "",
  duration_seconds: 0, status: "ready", progress: 100, error_code: "", error_detail: "", created_at: 10, updated_at: 10, last_opened_at: 0, unit_count: 12, size_bytes: 2048,
  read_percent: null, last_read_at: null, highlights: 0, collections: [], ...over,
});
const rowsOf = (items: object[]) => h.library.mockImplementation(async (kind: string) => ({ items: kind === "materials" ? items : [{ workspace_id: "c1", title: "Calculus", description: "", tabs: [], updated_at: 1 }], unavailable_workspaces: [] }));

beforeEach(() => {
  for (const mock of [h.library, h.push, h.replace, h.create, h.activate, h.add, h.remove, h.fetch]) mock.mockReset();
  window.history.replaceState(null, "", "/learning/reading/materials");
  h.fetch.mockResolvedValue({ ok: true, json: async () => ({ text: "Chapter one begins here." }) });
  h.activate.mockResolvedValue({});
  rowsOf([material("a"), material("b", { read_percent: 40, last_read_at: 100, highlights: 3, collections: [{ workspace_id: "c1", title: "Calculus" }] })]);
});

it("puts the one last read first, with how far, how much was marked, and a look inside", async () => {
  render(<MaterialLibraryPage />);
  const rows = await screen.findAllByTestId("material-row");
  expect(rows[0]).toHaveTextContent("Book b");
  expect(rows[0]).toHaveTextContent("40%");
  expect(rows[0]).toHaveTextContent("Calculus");
  expect(rows[1]).toHaveTextContent("Not opened yet");
  expect(await screen.findByText("Chapter one begins here.")).toBeTruthy();
  fireEvent.click(within(screen.getByTestId("material-detail")).getByRole("button", { name: "Go on reading" }));
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/learning/reading/c1"));
  expect(h.create).not.toHaveBeenCalled();
});

it("reads a material that is in no collection by giving it one of its own", async () => {
  h.create.mockResolvedValue({ workspace_id: "new" });
  render(<MaterialLibraryPage />);
  fireEvent.click((await screen.findAllByTestId("material-row"))[1]);
  fireEvent.click(await screen.findByRole("button", { name: "Open and read with the tutor" }));
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/learning/reading/new"));
  expect(h.create).toHaveBeenCalledWith({ title: "Book a", material_ids: ["a"] }, "");
});

it("deletes the ticked ones one by one, shows which failed and tries only those again", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  h.remove.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("It is in use.")).mockResolvedValue(undefined);
  render(<><BatchHost /><MaterialLibraryPage /></>);
  await screen.findAllByTestId("material-row");
  fireEvent.click(screen.getByRole("checkbox", { name: "Select every row on this page" }));
  fireEvent.click(within(screen.getByRole("region", { name: "Selected rows" })).getByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("dialog", { name: "Deleting 2 materials" });
  expect(confirm.mock.calls[0][0]).toContain("It also leaves these collections: Calculus.");
  expect(await within(dialog).findByText("It is in use.")).toBeTruthy();
  expect(within(dialog).getByRole("progressbar").getAttribute("aria-valuenow")).toBe("2");
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Try the failed ones again" })));
  expect(h.remove.mock.calls.map(([id]) => id)).toEqual(["b", "a", "a"]);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await act(async () => {});
  confirm.mockRestore();
});
