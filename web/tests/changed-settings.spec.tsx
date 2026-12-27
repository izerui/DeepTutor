import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useState } from "react";

const h = vi.hoisted(() => ({
  draft: "clean" as "clean" | "unsaved",
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/settings/appearance" }));
vi.mock("@/features/settings/store/SettingsStore", () => ({
  useSettings: () => ({ draftState: h.draft, saving: false, applying: false, saveDraft: vi.fn(), applyCatalog: vi.fn(), discardDraft: vi.fn(), toast: "" }),
}));

import { SettingRow } from "@/components/settings/shared";
import { SettingsToolbar } from "@/components/settings/SettingsToolbar";
import { setSettingsPending } from "@/lib/changed-settings";

afterEach(() => act(() => setSettingsPending(false)));

function Page() {
  const [size, setSize] = useState("100");
  const [lines, setLines] = useState(false);
  const [dark, setDark] = useState(false);
  // Stands in for the store, which knows the draft state on every render.
  // eslint-disable-next-line react-hooks/immutability
  h.draft = size !== "100" || lines ? "unsaved" : "clean";
  return (
    <>
      <SettingRow title="Text size" control={<select aria-label="size" value={size} onChange={(event) => setSize(event.target.value)}><option>100</option><option>120</option></select>} />
      <SettingRow title="Line numbers" control={<input aria-label="lines" type="checkbox" checked={lines} onChange={(event) => setLines(event.target.checked)} />} />
      <SettingRow instant title="Theme" control={<input aria-label="dark" type="checkbox" checked={dark} onChange={(event) => setDark(event.target.checked)} />} />
      <SettingsToolbar />
    </>
  );
}
const touch = (name: string) => {
  const control = screen.getByLabelText(name);
  fireEvent.focus(control);
  return control;
};

it("marks each changed row, counts and names them, and lets go when they are put back", async () => {
  render(<Page />);
  expect(screen.queryByRole("region", { name: "Unsaved changes" })).toBeNull();
  await act(async () => { fireEvent.change(touch("size"), { target: { value: "120" } }); });
  expect(screen.getByText("Text size").closest("[data-setting]")).toHaveAttribute("data-changed");
  await act(async () => { fireEvent.click(touch("lines")); });
  await act(async () => { fireEvent.click(touch("dark")); });
  expect(screen.getByText("2 not saved: Text sizesource list separatorLine numbers")).toBeTruthy();
  // Chosen and in effect at once: never "changed".
  expect(screen.getByText("Theme").closest("[data-setting]")).not.toHaveAttribute("data-changed");
  await act(async () => { fireEvent.change(touch("size"), { target: { value: "100" } }); });
  expect(screen.getByText("Text size").closest("[data-setting]")).not.toHaveAttribute("data-changed");
  expect(screen.getByText("1 not saved: Line numbers")).toBeTruthy();
  await act(async () => { fireEvent.click(touch("lines")); });
  expect(screen.queryByRole("region", { name: "Unsaved changes" })).toBeNull();
});
