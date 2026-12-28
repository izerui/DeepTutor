import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import BatchHost from "@/components/common/BatchHost";
import { runBatch, type BatchOutcome } from "@/lib/batch";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

const fill = (key: string, values?: Record<string, unknown>) => key.replace(/{{(\w+)}}/g, (_, name) => String(values?.[name]));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: "en" }, t: fill }) }));
vi.mock("i18next", () => ({ default: { t: (key: string, values?: Record<string, unknown>) => fill(key, values) } }));

// Its text loads by itself, after the test has moved on.
vi.mock("@/shared/ui/Tooltip", () => ({ default: ({ children }: { children: React.ReactNode }) => children, Tooltip: ({ children }: { children: React.ReactNode }) => children }));

const said: Notification[] = [];
const stop = subscribeNotifications((next) => said.push(next));
afterEach(() => { said.length = 0; });
const start = (work: (key: string) => Promise<unknown>, keys = ["a", "b", "c"]) => {
  render(<BatchHost />);
  let outcome!: Promise<BatchOutcome>;
  act(() => { outcome = runBatch({ title: "Deleting", items: keys.map((key) => ({ key, label: key.toUpperCase() })), work, said: (count) => `${count} deleted` }); });
  return outcome;
};

describe("runBatch", () => {
  it("never calls it a success when all of it failed", async () => {
    const outcome = start(() => Promise.reject(new Error("no")));
    fireEvent.click(await screen.findByText("Try the failed ones again"));
    await screen.findByText("Try the failed ones again");
    fireEvent.click((await screen.findAllByRole("button", { name: "Close" })).at(-1)!);
    expect((await outcome).complete).toBe(false);
    expect(said.map(({ message, tone }) => [message, tone])).toEqual([["3 failed", "error"]]);
  });

  it("says how many were done and how many were not, the failed ones first in the list", async () => {
    const outcome = start((key) => (key === "c" ? Promise.reject(new Error("locked")) : Promise.resolve()));
    await screen.findByText("Try the failed ones again");
    expect(screen.getAllByRole("listitem")[0].dataset.key).toBe("c");
    fireEvent.click(screen.getAllByRole("button", { name: "Close" }).at(-1)!);
    expect(await outcome).toEqual({ done: ["a", "b"], failed: ["c"], left: [], complete: false });
    expect(said[0].message).toBe("2 deleted · 1 failed");
  });

  it("stops after the one being done and can take the rest up again", async () => {
    let finish!: () => void;
    const seen: string[] = [];
    const outcome = start((key) => {
      seen.push(key);
      return key === "a" && !finish ? new Promise<void>((resolve) => { finish = resolve; }) : Promise.resolve();
    });
    fireEvent.click(await screen.findByRole("button", { name: "Stop" }));
    await act(async () => finish());
    expect(seen).toEqual(["a"]);
    fireEvent.click(await screen.findByText("Do the rest"));
    await waitFor(() => expect(seen).toEqual(["a", "b", "c"]));
    await act(async () => { expect((await outcome).complete).toBe(true); });
    expect(said.map(({ message, tone }) => [message, tone])).toEqual([["3 deleted", "success"]]);
  });

  it("does not let the list of one batch close the next one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const first = start(() => Promise.resolve());
    await screen.findByText("3 of 3 done");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Close" })); await first; });
    let finish!: () => void;
    let second!: Promise<BatchOutcome>;
    await act(async () => { second = runBatch({ title: "Again", items: [{ key: "x", label: "X" }, { key: "y", label: "Y" }], work: (key) => (key === "x" ? new Promise<void>((resolve) => { finish = resolve; }) : Promise.resolve()), said: (count) => `${count} deleted` }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    expect(screen.getByText("0 of 2 done")).toBeTruthy();
    await act(async () => { finish(); await vi.advanceTimersByTimeAsync(600); });
    expect((await second).done).toEqual(["x", "y"]);
    vi.useRealTimers();
  });

  it("leaves a single one's failure to the caller", async () => {
    await expect(start(() => Promise.reject(new Error("gone")), ["a"])).rejects.toThrow("gone");
    expect(said).toEqual([]);
    stop();
  });
});
