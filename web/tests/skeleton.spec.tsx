import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { LoadingCard, LoadingRows } from "@/shared/ui/LoadingRows";

it("marks only the waiting region busy and removes all loading signals on completion", () => {
  const { container, rerender } = render(
    <LoadingRows count={3}><LoadingCard lines={2} /></LoadingRows>,
  );
  const region = container.querySelector('[aria-busy="true"]')!;
  expect(region.children).toHaveLength(3);
  expect(region.textContent).toBe("");
  const blocks = region.querySelectorAll("[data-loading-skeleton]");
  expect(blocks).toHaveLength(9);
  for (const block of blocks) {
    expect(block).toHaveAttribute("aria-hidden", "true");
    expect(block).not.toHaveClass("animate-pulse");
  }
  rerender(<div>Ready</div>);
  expect(container.querySelector('[aria-busy="true"], [data-loading-skeleton]')).toBeNull();
});
