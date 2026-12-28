import { act, render } from "@testing-library/react";
import { startTransition, Suspense, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { onRouterTransitionStart } from "@/instrumentation-client";
import RouteProgressLine from "@/components/common/RouteProgressLine";

const route = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.path }));
const start = (href: string) => act(() => onRouterTransitionStart(href));
const pending = () => document.querySelector(".dt-navigation-pending");

afterEach(() => {
  route.path = "/";
  vi.useRealTimers();
});

describe("Route progress", () => {
  it("keeps linked tabs local and still indicates navigation to another area", () => {
    route.path = "/learning";
    render(<><RouteProgressLine /><main>
      <nav className="dt-under-tabs">
        <a href="/learning" aria-current="page">All</a>
        <a href="/tasks">Courses</a>
      </nav>
    </main></>);
    start("/tasks");
    expect(pending()).toBeNull();
    start("/market");
    expect(pending()).toBeInTheDocument();
  });

  it("appears while the destination is suspended in the router transition", () => {
    const waiting = new Promise<void>(() => {});
    function Page() {
      const [loading, setLoading] = useState(false);
      if (loading) throw waiting;
      return <button onClick={() => startTransition(() => {
        onRouterTransitionStart("/tasks");
        setLoading(true);
      })}>Go</button>;
    }
    const { getByRole } = render(
      <><RouteProgressLine /><Suspense fallback={null}><Page /></Suspense></>,
    );
    act(() => getByRole("button").click());
    expect(pending()).toBeInTheDocument();
  });

  it("starts before a push commits and clears on commit without wrapping history", () => {
    const push = history.pushState;
    const { rerender } = render(<RouteProgressLine />);
    expect(history.pushState).toBe(push);
    expect(pending()).toBeNull();
    start("/learning");
    expect(pending()).toBeInTheDocument();
    route.path = "/learning";
    rerender(<RouteProgressLine />);
    expect(pending()).toBeNull();
  });

  it("compares traversal URLs to the rendered route, even after the address changed", () => {
    route.path = "/learning";
    render(<RouteProgressLine />);
    start(location.href);
    expect(pending()).toBeInTheDocument();
  });

  it("ignores query, hash, external URLs and local address corrections", () => {
    render(<RouteProgressLine />);
    for (const href of ["/?workspace=1", "/#notes", "https://other.invalid/page"]) {
      start(href);
      expect(pending()).toBeNull();
    }
    history.replaceState(null, "", "/reading/session");
    expect(pending()).toBeNull();
    history.replaceState(null, "", "/");
  });

  it("expires only the most recent abandoned transition and cleans up on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(<RouteProgressLine />);
    start("/learning");
    act(() => vi.advanceTimersByTime(3000));
    start("/tasks");
    act(() => vi.advanceTimersByTime(1000));
    expect(pending()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(pending()).toBeNull();
    start("/practice");
    unmount();
    start("/tasks");
    expect(vi.getTimerCount()).toBe(0);
  });
});
