import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pathnameRef = { current: "/" };
vi.mock("next/navigation", () => ({
  usePathname: () => pathnameRef.current,
}));

import RouteProgressLine from "@/components/common/RouteProgressLine";

beforeEach(() => {
  pathnameRef.current = "/";
  history.replaceState(null, "", "/");
  document.body.removeAttribute("data-route-pending");
});

const pendingAttr = () => document.body.hasAttribute("data-route-pending");

describe("RouteProgressLine", () => {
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

  it("不改 pathname 的合成 popstate 不置标记", () => {
    render(<RouteProgressLine />);
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(pendingAttr()).toBe(false);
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

describe("RouteProgressLine 终审修复", () => {
  it("popstate 且 pathname 变化才置标记", async () => {
    const { unmount } = render(<RouteProgressLine />);
    history.pushState(null, "", "/a");
    expect(pendingAttr()).toBe(true);
    document.body.removeAttribute("data-route-pending");
    const popOnce = () =>
      new Promise<void>((resolve) =>
        window.addEventListener("popstate", () => resolve(), { once: true }),
      );
    const popped = popOnce();
    history.back();
    await popped;
    expect(pendingAttr()).toBe(true);
    unmount();
  });

  it("popstate 不改 pathname（query-only 回退）不置标记", () => {
    render(<RouteProgressLine />);
    // 用 replaceState 模拟同 pathname 的回退，避免 jsdom history 跨测试共享栈的污染
    history.replaceState(null, "", "/?y=1");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(pendingAttr()).toBe(false);
  });

  it("replaceState 原地改写不触发进度线（阅读工作区地址校正场景）", () => {
    render(<RouteProgressLine />);
    history.pushState(null, "", "/reading/ws1");
    document.body.removeAttribute("data-route-pending");
    history.replaceState(null, "", "/reading/ws1/sessions/9");
    expect(pendingAttr()).toBe(false);
  });

  it("卸载后 popstate 不再置标记", async () => {
    const { unmount } = render(<RouteProgressLine />);
    unmount();
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(pendingAttr()).toBe(false);
  });
});
