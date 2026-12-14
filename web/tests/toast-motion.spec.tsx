import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

import ToastViewport from "@/components/common/ToastViewport";
import { notify } from "@/lib/notifications";

// Prototype rule (docs/design/spec/motion.md): messages enter in 200ms and
// leave in 160ms, so a toast plays its exit before it is removed.
describe("toast motion", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("enters with the rise animation", () => {
    render(<ToastViewport />);
    act(() => notify("Saved", { durationMs: 4000 }));
    expect(screen.getByText("Saved").closest(".dt-toast")?.getAttribute("data-leaving")).toBeNull();
  });

  it("plays the exit before removing a dismissed toast", () => {
    render(<ToastViewport />);
    act(() => notify("Saved", { durationMs: 4000 }));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.getByText("Saved").closest(".dt-toast")?.getAttribute("data-leaving")).toBe("true");
    act(() => vi.advanceTimersByTime(160));
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("plays the exit when a toast times out", () => {
    render(<ToastViewport />);
    act(() => notify("Saved", { durationMs: 1000 }));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Saved").closest(".dt-toast")?.getAttribute("data-leaving")).toBe("true");
    act(() => vi.advanceTimersByTime(160));
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("stacks pills at the bottom centre and marks errors apart", () => {
    render(<ToastViewport />);
    act(() => notify("Saved", { durationMs: 4000 }));
    act(() => notify("Could not save", { tone: "error", durationMs: 4000 }));
    expect(screen.getByRole("status").classList.contains("dt-toast-stack")).toBe(true);
    expect(screen.getByText("Saved").closest(".dt-toast")?.getAttribute("data-tone")).toBe("info");
    expect(screen.getByText("Could not save").closest(".dt-toast")?.getAttribute("data-tone")).toBe("error");
  });
});
