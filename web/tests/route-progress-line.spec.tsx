import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pathnameRef = { current: "/" };
vi.mock("next/navigation", () => ({
  usePathname: () => pathnameRef.current,
}));

import RouteProgressLine from "@/components/common/RouteProgressLine";

const pendingAttr = () => document.body.hasAttribute("data-route-pending");

describe("RouteProgressLine", () => {
  beforeEach(() => {
    pathnameRef.current = "/";
    history.replaceState(null, "", "/");
    document.body.removeAttribute("data-route-pending");
  });

  it("程序化 pushState 改变 pathname 时置 pending 标记", () => {
    render(<RouteProgressLine />);
    history.pushState(null, "", "/learning");
    expect(pendingAttr()).toBe(true);
  });

  it("query-only 变化不算导航", () => {
    render(<RouteProgressLine />);
    history.pushState(null, "", "/?workspace=1");
    expect(pendingAttr()).toBe(false);
  });

  it("pathname 渲染完成后清除标记", async () => {
    const { rerender } = render(<RouteProgressLine />);
    history.pushState(null, "", "/learning");
    expect(pendingAttr()).toBe(true);
    pathnameRef.current = "/learning";
    rerender(<RouteProgressLine />);
    await waitFor(() => expect(pendingAttr()).toBe(false));
  });

  it("popstate（前进/后退）也置 pending 标记", () => {
    render(<RouteProgressLine />);
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(pendingAttr()).toBe(true);
  });

  it("卸载后清除标记并还原 history 方法", () => {
    const orig = history.pushState;
    const { unmount } = render(<RouteProgressLine />);
    history.pushState(null, "", "/learning");
    expect(pendingAttr()).toBe(true);
    unmount();
    expect(pendingAttr()).toBe(false);
    expect(history.pushState).toBe(orig);
  });
});
