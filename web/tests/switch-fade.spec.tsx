import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSwitchFade } from "@/components/common/useSwitchFade";

// Prototype rule (docs/design/spec/motion.md): a panel shows directly on first
// open, fades in for 160ms only when the learner switches to another item, and
// re-selecting the current item does not replay anything.
function Panel({ item }: { item: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwitchFade(ref, item);
  return <div ref={ref}>{item}</div>;
}

let animate: ReturnType<typeof vi.fn>;
let reduced = false;

beforeEach(() => {
  reduced = false;
  animate = vi.fn();
  Object.defineProperty(HTMLElement.prototype, "animate", { value: animate, configurable: true });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduce") ? reduced : false,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSwitchFade", () => {
  it("shows the first item directly", () => {
    render(<Panel item="a" />);
    expect(animate).not.toHaveBeenCalled();
  });

  it("fades in for 160ms when the item changes", () => {
    const view = render(<Panel item="a" />);
    view.rerender(<Panel item="b" />);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0 }, { opacity: 1 }],
      expect.objectContaining({ duration: 160 }),
    );
  });

  it("does not replay when the same item is chosen again", () => {
    const view = render(<Panel item="a" />);
    view.rerender(<Panel item="a" />);
    expect(animate).not.toHaveBeenCalled();
  });

  it("stays still when the learner asks for reduced motion", () => {
    reduced = true;
    const view = render(<Panel item="a" />);
    view.rerender(<Panel item="b" />);
    expect(animate).not.toHaveBeenCalled();
  });
});
