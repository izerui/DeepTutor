import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// Prototype space.html "聊天历史": a subject shows its face, "Reopen" is a
// bordered button, and archiving or deleting it is in the row's menu.
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }) }));

import ChatHistoryTable from "@/components/space/ChatHistoryTable";
import type { StudyCourse } from "@/lib/courses-api";
import type { SessionSummary } from "@/lib/session-api";

it("shows the subject's mark and a bordered Reopen with room for every action", () => {
  const session = {
    session_id: "s1", title: "Limits", updated_at: Date.now() / 1000, message_count: 4,
    preferences: { course_id: "c1" }, status: "idle",
  } as unknown as SessionSummary;
  const course = { id: "c1", name: "Calculus", color: "#C65D2E" } as StudyCourse;
  render(<ChatHistoryTable sessions={[session]} courses={[course]} onOpen={vi.fn()} onArchive={vi.fn()} onRestore={vi.fn()} onDelete={vi.fn()} />);
  const row = screen.getAllByRole("row")[1];
  expect(within(row).getByText("Calculus").parentElement?.querySelector("[data-item-mark]")).not.toBeNull();
  expect(within(row).getByRole("button", { name: "Reopen" }).className).toContain("border");
  fireEvent.click(within(row).getByRole("button", { name: "More actions" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Archive", "Delete permanently"]);
});
