import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const { api, i18n } = vi.hoisted(() => ({
  // One stable `t`, as the real hook gives: effects that depend on it must not rerun every render.
  i18n: { t: (key: string) => key, i18n: { language: "en" } },
  api: {
    listMyCourses: vi.fn(() => Promise.resolve([])),
    listMyTasks: vi.fn(() => Promise.resolve([])),
    listAssignedTasks: vi.fn(() => Promise.resolve([])),
    listAssignedCourses: vi.fn(() => Promise.resolve([])),
    getAssignedTask: vi.fn(),
  },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => i18n }));
vi.mock("@/lib/tasks-api", async (orig) => ({ ...(await orig<object>()), ...api }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false, loading: false }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

import TasksHub from "@/components/tasks/TasksHub";

it("the header's create opens Created with the title ready, once", async () => {
  render(<TasksHub />);
  fireEvent.click(screen.getByRole("button", { name: "Create a course" }));
  const title = await screen.findByPlaceholderText("New course title");
  await waitFor(() => expect(document.activeElement).toBe(title));
  await act(async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); });

  // Going to "Learning" and back is a plain visit: the field is not grabbed again.
  title.blur();
  fireEvent.click(screen.getByRole("tab", { name: "Courses tab: learning" }));
  await act(async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); });
  fireEvent.click(screen.getByRole("tab", { name: "Courses tab: created" }));
  const again = await screen.findByPlaceholderText("New course title");
  await act(async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); });
  expect(document.activeElement).not.toBe(again);
});
