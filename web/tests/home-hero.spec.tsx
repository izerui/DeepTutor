import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({ llm: true, push: vi.fn(), pending: [] as Array<[string, string]> }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: fixture.push }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/access/CapabilityAccessContext", () => ({
  useCapabilityAccess: () => ({ has: () => fixture.llm }),
}));
vi.mock("@/lib/pending-prompt", () => ({
  setPendingPrompt: (text: string, scope: string) => fixture.pending.push([text, scope]),
}));
vi.mock("@/lib/workspace-scope", () => ({
  navigateTask: (href: string, push: (href: string) => void) => push(href),
}));

import HomeHero from "@/components/home/HomeHero";

afterEach(() => {
  fixture.llm = true;
  fixture.push.mockReset();
  fixture.pending = [];
});

describe("HomeHero", () => {
  it("hands the question to Chat as a prefilled prompt", () => {
    render(<HomeHero />);
    const box = screen.getByRole("textbox", { name: "What do you want to learn today?" });
    fireEvent.change(box, { target: { value: "  Why does e^y give y'?  " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(fixture.pending).toEqual([["Why does e^y give y'?", "chat"]]);
    expect(fixture.push).toHaveBeenCalledWith("/chat");
  });

  it("fills the box from an example without sending", () => {
    render(<HomeHero />);
    fireEvent.click(screen.getByRole("button", { name: "Quiz me on what I learned today" }));
    expect(screen.getByRole("textbox", { name: "What do you want to learn today?" })).toHaveValue(
      "Quiz me on what I learned today",
    );
    expect(fixture.push).not.toHaveBeenCalled();
  });

  it("is disabled for accounts without model access", () => {
    fixture.llm = false;
    render(<HomeHero />);
    const box = screen.getByRole("textbox", { name: "What do you want to learn today?" });
    expect(box).toBeDisabled();
    expect(screen.getByText("Locked — contact your administrator to get access.")).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(fixture.push).not.toHaveBeenCalled();
  });
});
