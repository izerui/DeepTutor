import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

import { BackToLatest } from "@/components/chat/BackToLatest";

beforeEach(() => vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => { queueMicrotask(() => run(0)); return 0; }));
afterEach(() => vi.unstubAllGlobals());

const scroll = (root: HTMLElement, top: number) => act(async () => {
  root.scrollTop = top;
  fireEvent.scroll(root);
});

it("appears only after going up, far from the end, and leads back down", async () => {
  render(<div data-chat-scroll-root="true" data-testid="root"><BackToLatest /></div>);
  const root = screen.getByTestId("root");
  Object.defineProperties(root, { scrollHeight: { value: 3000 }, clientHeight: { value: 500 } });
  root.scrollTo = vi.fn();
  // A long opening page that nobody scrolled up: nothing to go back to.
  await scroll(root, 100);
  expect(screen.queryByRole("button")).toBeNull();
  await scroll(root, 2500);
  await scroll(root, 1000);
  fireEvent.click(screen.getByRole("button", { name: "Back to the latest" }));
  expect(root.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 3000 }));
  await scroll(root, 2500);
  expect(screen.queryByRole("button")).toBeNull();
});
