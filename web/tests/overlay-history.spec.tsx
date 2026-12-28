import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ConfirmHost from "@/components/common/ConfirmHost";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { leaveTo } from "@/lib/leave-guard";
import { Dialog } from "@/shared/ui/Dialog";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: "en" }, t: (key: string) => key }) }));
vi.mock("i18next", () => ({ default: { t: (key: string) => key } }));

/** jsdom goes back in a later task. */
const back = async () => {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 250));
  });
};
beforeEach(() => {
  window.history.pushState({ app: 1 }, "", "/before");
  window.history.pushState({ app: 1 }, "", "/list");
});

function Page({ nested = false }: { nested?: boolean }) {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <>
      <button onClick={() => setOuter(true)}>Open</button>
      <Dialog open={outer} title="Outer" onClose={() => setOuter(false)} footer={<button onClick={() => setOuter(false)}>Done</button>}>
        <input aria-label="Name" defaultValue="" />
        {nested ? <button onClick={() => setInner(true)}>More</button> : null}
      </Dialog>
      <Dialog open={inner} title="Inner" onClose={() => setInner(false)}><p>Inside</p></Dialog>
      <ConfirmHost />
    </>
  );
}

describe("the back button and what is open", () => {
  it("closes the topmost layer, one at a time, and only then leaves the page", async () => {
    render(<Page nested />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("More"));
    await back();
    expect(screen.queryByText("Inside")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Outer" })).toBeTruthy();
    await back();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.location.pathname).toBe("/list");
    await back();
    expect(window.location.pathname).toBe("/before");
  });

  it("does not cost an extra press after a layer was closed with its button", async () => {
    render(<Page />);
    for (let i = 0; i < 2; i += 1) {
      fireEvent.click(screen.getByText("Open"));
      fireEvent.click(screen.getByText("Done"));
    }
    await back();
    expect(window.location.pathname).toBe("/before");
  });

  it("goes back to the page, not past it, after going somewhere from a layer", async () => {
    render(<Page />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Done"));
    window.history.pushState({ app: 1 }, "", "/detail");
    await back();
    expect(window.location.pathname).toBe("/list");
    await back();
    expect(window.location.pathname).toBe("/before");
  });

  it("goes forward again without an extra press", async () => {
    render(<Page />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Done"));
    window.history.pushState({ app: 1 }, "", "/detail");
    await back();
    await back();
    expect(window.location.pathname).toBe("/before");
    const forward = () => act(async () => {
      window.history.forward();
      await new Promise((resolve) => setTimeout(resolve, 250));
    });
    await forward();
    expect(window.location.pathname).toBe("/list");
    await forward();
    expect(window.location.pathname).toBe("/detail");
  });

  it("lets a new address take the spare entry over", async () => {
    render(<Page />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Done"));
    window.history.replaceState({ app: 1 }, "", "/list?q=x");
    await back();
    expect(window.location.pathname + window.location.search).toBe("/list");
  });

  it("gives Escape to the topmost layer only", () => {
    render(<Page nested />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("More"));
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByText("Inside")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Outer" })).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("closing a layer one has written in", () => {
  const write = () => {
    fireEvent.click(screen.getByText("Open"));
    fireEvent.focusIn(screen.getByLabelText("Name"));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada" } });
  };
  it("asks before losing it, by Escape as by back, and keeps it when one goes on", async () => {
    render(<Page />);
    write();
    await back();
    fireEvent.click(screen.getByText("Keep editing"));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
    await act(async () => {});
    fireEvent.keyDown(document.body, { key: "Escape" });
    fireEvent.click(await screen.findByText("Close without saving"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(window.location.pathname).toBe("/list");
  });
  it("does not ask when nothing changed, or when a button says what it does", () => {
    render(<Page />);
    write();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "" } });
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    write();
    fireEvent.click(screen.getByText("Done"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

it("asks when a form says it is unsaved, whatever was changed in it", async () => {
  const onClose = vi.fn();
  render(<><Dialog open title="Event" onClose={onClose}><form data-unsaved="" /></Dialog><ConfirmHost /></>);
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(screen.getByText("Close without saving")); });
  expect(onClose).toHaveBeenCalledOnce();
});

describe("leaving a page with unsaved changes", () => {
  const arrived = vi.fn();
  function Editor({ dirty = true, within }: { dirty?: boolean; within?: string }) {
    useLeaveGuard(dirty, { within });
    return (
      <>
        <a href="/settings/two" onClick={(event) => { event.preventDefault(); arrived("two"); }}>Two</a>
        <a href="/else" onClick={(event) => { event.preventDefault(); arrived("else"); }}>Else</a>
        <ConfirmHost />
      </>
    );
  }
  beforeEach(() => arrived.mockClear());

  it("asks on a link, stays or goes on as told", async () => {
    render(<Editor />);
    fireEvent.click(screen.getByText("Else"));
    fireEvent.click(await screen.findByText("Keep editing"));
    expect(arrived).not.toHaveBeenCalled();
    await act(async () => {});
    fireEvent.click(screen.getByText("Else"));
    fireEvent.click(await screen.findByText("Leave without saving"));
    await waitFor(() => expect(arrived).toHaveBeenCalledWith("else"));
  });
  it("asks on a jump made in code, but not where the edits live on", async () => {
    render(<Editor within="/settings" />);
    fireEvent.click(screen.getByText("Two"));
    expect(arrived).toHaveBeenCalledWith("two");
    const go = vi.fn();
    act(() => leaveTo("/else", go));
    fireEvent.click(await screen.findByText("Leave without saving"));
    await waitFor(() => expect(go).toHaveBeenCalled());
  });
  it("asks on back, and then leaves in one go", async () => {
    render(<Editor />);
    await back();
    expect(window.location.pathname).toBe("/list");
    fireEvent.click(screen.getByText("Leave without saving"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 400)); });
    expect(window.location.pathname).toBe("/before");
  });
  it("asks when several steps are taken at once, without the app hearing of the move", async () => {
    window.history.pushState({ app: 1 }, "", "/list?tab=2");
    render(<Editor />);
    const moved = vi.fn();
    window.addEventListener("popstate", moved);
    await act(async () => { window.history.go(-2); await new Promise((resolve) => setTimeout(resolve, 300)); });
    expect(window.location.search).toBe("?tab=2");
    expect(moved).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Leave without saving"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 300)); });
    expect(window.location.pathname).toBe("/before");
    expect(moved).toHaveBeenCalledOnce();
    window.removeEventListener("popstate", moved);
  });
  it("keeps the way forward while it asks", async () => {
    window.history.pushState({ app: 1 }, "", "/ahead");
    await back();
    expect(window.location.pathname).toBe("/list");
    render(<Editor />);
    const forward = () => act(async () => { window.history.forward(); await new Promise((resolve) => setTimeout(resolve, 300)); });
    await forward();
    expect(window.location.pathname).toBe("/list");
    await act(async () => { fireEvent.click(screen.getByText("Keep editing")); });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 200)); });
    await forward();
    fireEvent.click(screen.getByText("Leave without saving"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 300)); });
    expect(window.location.pathname).toBe("/ahead");
  });
  it("asks for what is written in a layer too, when several steps skip its own entry", async () => {
    render(<Page />);
    fireEvent.click(screen.getByText("Open"));
    fireEvent.focusIn(screen.getByLabelText("Name"));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada" } });
    await act(async () => { window.history.go(-2); await new Promise((resolve) => setTimeout(resolve, 300)); });
    expect(window.location.pathname).toBe("/list");
    await act(async () => { fireEvent.click(screen.getByText("Keep editing")); });
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
  });
  it("lets one go back to where the edits live on", async () => {
    window.history.replaceState({ app: 1 }, "", "/settings/one");
    window.history.pushState({ app: 1 }, "", "/settings/two");
    render(<Editor within="/settings" />);
    await back();
    expect(window.location.pathname).toBe("/settings/one");
    expect(screen.queryByText("Leave without saving")).toBeNull();
    await back();
    expect(window.location.pathname).toBe("/settings/one");
    expect(screen.getByText("Leave without saving")).toBeTruthy();
  });
  it("is out of the way once everything is saved", async () => {
    const { rerender } = render(<Editor />);
    rerender(<Editor dirty={false} />);
    fireEvent.click(screen.getByText("Else"));
    expect(arrived).toHaveBeenCalledWith("else");
    await back();
    expect(window.location.pathname).toBe("/before");
  });
});
