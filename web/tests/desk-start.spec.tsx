import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({ llm: true, push: vi.fn(), pending: [] as Array<[string, string]> }));

vi.mock("next/navigation", () => ({ usePathname: () => '/', useRouter: () => ({ push: fixture.push }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/access/CapabilityAccessContext", () => ({
  useCapabilityAccess: () => ({ has: () => fixture.llm }),
}));
vi.mock("@/lib/pending-prompt", () => ({
  setPendingPrompt: (text: string, scope: string) => fixture.pending.push([text, scope]),
}));
vi.mock("@/lib/workspace-scope", () => ({
  assetPath: (path: string) => path,
  scopedUrl: (path: string) => path,
  navigateTask: (href: string, push: (href: string) => void) => push(href),
}));

import { DeskStart } from "@/components/home/StudyDesk";

afterEach(() => {
  fixture.llm = true;
  fixture.push.mockReset();
  fixture.pending = [];
});

describe("DeskStart", () => {
  it("turns a topic into a new mastery goal, filled in", () => {
    render(<DeskStart heading />);
    const box = screen.getByRole("textbox", { name: "Learn a topic" });
    fireEvent.change(box, { target: { value: "  Linear algebra  " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(fixture.pending).toEqual([["Linear algebra", "mastery_goal"]]);
    expect(fixture.push).toHaveBeenCalledWith("/learning/mastery?create=1");
  });

  it("hands a question to Chat as a prefilled prompt and keeps each draft", () => {
    render(<DeskStart heading />);
    fireEvent.change(screen.getByRole("textbox", { name: "Learn a topic" }), { target: { value: "Calculus" } });
    fireEvent.click(screen.getByRole("tab", { name: "Ask a question" }));
    const box = screen.getByRole("textbox", { name: "Ask a question" });
    expect(box).toHaveValue("");
    fireEvent.change(box, { target: { value: "Why does e^y give y'?" } });
    fireEvent.click(screen.getByRole("tab", { name: "Learn a topic" }));
    expect(screen.getByRole("textbox", { name: "Learn a topic" })).toHaveValue("Calculus");
    fireEvent.click(screen.getByRole("tab", { name: "Ask a question" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask the tutor" }));
    expect(fixture.pending).toEqual([["Why does e^y give y'?", "chat"]]);
    expect(fixture.push).toHaveBeenCalledWith("/chat");
  });

  it("sends material to the reading library's upload", () => {
    render(<DeskStart heading />);
    fireEvent.click(screen.getByRole("tab", { name: "Read material" }));
    fireEvent.click(screen.getByRole("button", { name: "Add material" }));
    expect(fixture.push).toHaveBeenCalledWith(expect.stringContaining("?create=1"));
    expect(fixture.pending).toEqual([]);
  });

  it("fills the box from an example without sending", () => {
    render(<DeskStart heading />);
    fireEvent.click(screen.getByRole("button", { name: "Linear algebra from scratch" }));
    expect(screen.getByRole("textbox", { name: "Learn a topic" })).toHaveValue("Linear algebra from scratch");
    expect(fixture.push).not.toHaveBeenCalled();
  });

  it("is disabled for accounts without model access", () => {
    fixture.llm = false;
    render(<DeskStart heading />);
    const box = screen.getByRole("textbox", { name: "Learn a topic" });
    expect(box).toBeDisabled();
    expect(screen.getByText("This part uses AI, which is not on for your account yet. Ask your administrator to turn it on; it opens as soon as they do.")).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(fixture.push).not.toHaveBeenCalled();
  });
});
