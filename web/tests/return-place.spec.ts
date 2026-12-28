import { beforeEach, describe, expect, it, vi } from "vitest";

import { installReturnPlace, rememberRow, returnedRow } from "@/lib/return-place";

installReturnPlace(window);

function page(height: number): HTMLElement {
  const scroller = document.createElement("div");
  scroller.setAttribute("data-feature-page", "");
  Object.defineProperties(scroller, { scrollHeight: { value: height, configurable: true }, clientHeight: { value: 100 } });
  document.body.replaceChildren(scroller);
  return scroller;
}
const go = (address: string) => window.history.pushState(null, "", address);
const back = async () => {
  window.history.back();
  await new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));
};

describe("coming back to a page", () => {
  beforeEach(() => go("/list?page=2"));

  it("scrolls to where one was once the list is long enough, and finds the row that was open", async () => {
    const list = page(2000);
    list.scrollTop = 640;
    list.dispatchEvent(new Event("scroll"));
    rememberRow("r7");
    go("/detail");
    const detail = page(300);
    await back();
    expect(returnedRow()).toBe("r7");
    // The page left is still drawn: it is not the one to scroll.
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(detail.scrollTop).toBe(0);
    const again = page(150);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(again.scrollTop).toBe(0);
    Object.defineProperty(again, "scrollHeight", { value: 2000 });
    await vi.waitFor(() => expect(again.scrollTop).toBe(640));
  });

  it("starts at the top when one follows a link there", () => {
    rememberRow("r7");
    go("/other");
    window.dispatchEvent(new CustomEvent("dt:route-start", { detail: "/list" }));
    go("/list?page=2");
    expect(returnedRow()).toBeNull();
  });

  it("leaves the page alone once one scrolls by hand", async () => {
    const list = page(2000);
    list.scrollTop = 500;
    list.dispatchEvent(new Event("scroll"));
    go("/detail");
    page(300);
    await back();
    window.dispatchEvent(new Event("wheel"));
    const again = page(2000);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(again.scrollTop).toBe(0);
  });
});
