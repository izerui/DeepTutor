import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Prototype kb.html「试着查一下」: which passages a question finds, before asking the tutor.
const h = vi.hoisted(() => ({ look: vi.fn() }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")) }),
}));
vi.mock("@/features/knowledge/api/client", () => ({ tryKnowledgeBase: h.look }));

import KbTrySection from "@/components/knowledge/KbTrySection";

beforeEach(() => h.look.mockReset());
const ask = (words: string) => {
  fireEvent.change(screen.getByRole("textbox", { name: "What to look up" }), { target: { value: words } });
  fireEvent.click(screen.getByRole("button", { name: "Look it up" }));
};

it("shows each passage with its document and page", async () => {
  h.look.mockResolvedValue({ hits: [{ title: "Limits.pdf", page: "135", text: "Only if the quotient has a limit.", score: 0.864 }], problem: null });
  render(<KbTrySection kbName="calculus" />);
  expect(screen.getByRole("button", { name: "Look it up" })).toBeDisabled();
  ask(" When does it fail? ");
  expect(await screen.findByText("Only if the quotient has a limit.")).toBeInTheDocument();
  expect(screen.getByText("Limits.pdf")).toBeInTheDocument();
  expect(screen.getByText("Page 135")).toBeInTheDocument();
  expect(screen.getByText("0.86")).toBeInTheDocument();
  expect(h.look).toHaveBeenCalledWith("calculus", "When does it fail?");
});

it("says when nothing fits, and what is wrong when it cannot look", async () => {
  h.look.mockResolvedValueOnce({ hits: [], problem: null }).mockResolvedValueOnce({ hits: [], problem: "Rebuild the index first." });
  render(<KbTrySection kbName="calculus" />);
  ask("weather");
  expect(await screen.findByText(/Nothing here fits that/)).toBeInTheDocument();
  ask("limits");
  expect(await screen.findByRole("alert")).toHaveTextContent("Rebuild the index first.");
  expect(screen.queryByText(/Nothing here fits that/)).toBeNull();
});
