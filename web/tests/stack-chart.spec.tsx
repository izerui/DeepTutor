import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StackChart } from "@/shared/ui/StackChart";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const show = (onPick = vi.fn()) => {
  render(<StackChart label="Time" format={(value) => `${value} min`} hint="Hide" onPick={onPick} pickHint="Go"
    series={[{ key: "a", label: "Reading", color: "red" }, { key: "b", label: "Practice", color: "blue" }]}
    rows={[{ key: "d1", label: "Mon", full: "Monday", values: { a: 5, b: 1 } }, { key: "d2", label: "Tue", full: "Tuesday", values: { a: 2 } }]} />);
  return onPick;
};
const column = (name: RegExp) => screen.getByRole("button", { name });

describe("StackChart", () => {
  it("goes to the day with one click of a mouse", () => {
    const onPick = show();
    fireEvent.pointerDown(column(/Monday/), { pointerType: "mouse" });
    fireEvent.click(column(/Monday/));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ key: "d1" }));
  });
  it("shows a finger the numbers first and goes on with the second tap", () => {
    const onPick = show();
    const tap = () => {
      fireEvent.pointerDown(column(/Monday/), { pointerType: "touch" });
      fireEvent.pointerUp(column(/Monday/), { pointerType: "touch" });
      fireEvent.click(column(/Monday/));
    };
    tap();
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByText("Go")).toBeTruthy();
    tap();
    expect(onPick).toHaveBeenCalledOnce();
  });
  it("says so when every part is hidden, and brings them back", () => {
    show();
    for (const name of ["Reading", "Practice"]) fireEvent.click(screen.getByRole("button", { name: new RegExp(name) }));
    expect(screen.getByText("Every part is hidden.")).toBeTruthy();
    fireEvent.click(screen.getByText("Show them all"));
    expect(screen.queryByText("Every part is hidden.")).toBeNull();
  });
});
