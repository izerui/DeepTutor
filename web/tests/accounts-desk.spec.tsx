import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// Administration › Accounts (prototype admin.html, "账号").
const h = vi.hoisted(() => ({
  admin: {
    listUsers: vi.fn(), deleteUser: vi.fn(), setUserRole: vi.fn(), resetUserPassword: vi.fn(), createUser: vi.fn(), importUsers: vi.fn(),
  },
  grant: { fetchUserGrant: vi.fn(), saveUserGrant: vi.fn() },
  usage: vi.fn(),
  t: (key: string, values?: Record<string, unknown>) => key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? "")),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: "en" } }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/users", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ userId: "u1", isAdmin: true, enabled: true }) }));
vi.mock("@/lib/admin-api", () => h.admin);
vi.mock("@/features/multi-user/api", () => h.grant);
vi.mock("@/lib/workbench-api", async () => ({ ...(await vi.importActual<typeof import("@/lib/workbench-api")>("@/lib/workbench-api")), getAiOverview: h.usage }));
vi.mock("@/components/catalog/AdminNav", () => ({ AdminNav: ({ action }: { action: React.ReactNode }) => <header>{action}</header> }));
vi.mock("@/components/admin/RegistrationToggle", () => ({ RegistrationToggle: () => null }));
vi.mock("@/features/multi-user/components/MigrationResultsNotice", () => ({ MigrationResultsNotice: () => null }));
vi.mock("@/features/multi-user/components/GrantEditor", () => ({ GrantEditor: () => <p>grants</p> }));
vi.mock("@/features/multi-user/components/BookPermissionEditor", () => ({ BookPermissionEditor: () => null }));
vi.mock("@/features/multi-user/components/LearnerProfileEditor", () => ({ LearnerProfileEditor: () => null }));

import { AccountsDesk } from "@/components/admin/AccountsDesk";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

const account = (id: string, username: string, role = "learner") => ({ id, username, role, created_at: "2026-12-01T08:00:00Z" });

beforeEach(() => {
  for (const mock of [...Object.values(h.admin), ...Object.values(h.grant), h.usage]) mock.mockReset();
  window.history.replaceState(null, "", "/admin/users");
  h.admin.listUsers.mockResolvedValue([account("u1", "root", "admin"), account("u2", "sara"), account("u3", "sam")]);
  h.usage.mockResolvedValue({ days: [], accounts: [{ user_id: "u2", used: 900, limit: 1000 }, { user_id: "u3", used: 0, limit: 1000 }] });
  h.grant.fetchUserGrant.mockResolvedValue({ user_id: "u2", skills: ["kept"], ai_daily_tokens: null });
  h.grant.saveUserGrant.mockImplementation(async (_id: string, grant: unknown) => grant);
});

async function show() {
  render(<AccountsDesk />);
  await screen.findByText("sara");
  await act(async () => {});
}
const row = (name: string) => screen.getAllByTestId("account-row").find((item) => within(item).queryByText(name))!;

it("lists everyone, narrows by role and by today's AI, and shows how much of it went", async () => {
  await show();
  expect(within(row("sara")).getByText("90%")).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "Role" }), { target: { value: "admin" } });
  expect(screen.getAllByTestId("account-row")).toHaveLength(1);
  fireEvent.change(screen.getByRole("combobox", { name: "Role" }), { target: { value: "" } });
  // The first row left is a learner; their own limit is read then.
  await act(async () => { fireEvent.change(screen.getByRole("combobox", { name: "AI today" }), { target: { value: "low" } }); });
  expect(screen.getAllByTestId("account-row").map((item) => item.textContent)).toEqual([expect.stringContaining("sara")]);
});

it("does not let an administrator demote, delete or tick themselves", async () => {
  await show();
  const detail = screen.getByTestId("account-detail"); // the first row: oneself
  expect(within(detail).getByRole("button", { name: "Make a learner" })).toBeDisabled();
  expect(within(row("root")).getByRole("checkbox")).toBeDisabled();
  fireEvent.click(within(detail).getByRole("button", { name: "More" }));
  expect(screen.getByRole("menuitem", { name: "Delete user" })).toBeDisabled();
});

it("asks before promoting, and offers to take a new role back", async () => {
  const said: Notification[] = [];
  const stop = subscribeNotifications((message) => said.push(message));
  vi.spyOn(window, "confirm").mockReturnValue(true);
  h.admin.setUserRole.mockResolvedValue(undefined);
  await show();
  fireEvent.click(row("sara"));
  fireEvent.click(await screen.findByRole("button", { name: "Promote to admin" }));
  await waitFor(() => expect(h.admin.setUserRole).toHaveBeenCalledWith("sara", "admin"));
  await waitFor(() => expect(said).toHaveLength(1));
  await act(async () => said[0].action?.run());
  expect(h.admin.setUserRole).toHaveBeenLastCalledWith("sara", "learner");
  stop();
});

it("saves a learner's own AI limit at once and keeps the rest of the grant", async () => {
  await show();
  fireEvent.click(row("sara"));
  fireEvent.change(await screen.findByRole("combobox", { name: "Daily AI limit" }), { target: { value: "200000" } });
  await waitFor(() => expect(h.grant.saveUserGrant).toHaveBeenCalledWith("u2", { user_id: "u2", skills: ["kept"], ai_daily_tokens: 200000 }));
  await act(async () => {});
});

it("deletes several one after another; one that fails stays in the list", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  h.admin.deleteUser.mockImplementation(async (name: string) => { if (name === "sam") throw new Error("busy"); });
  await show();
  for (const name of ["sara", "sam"]) fireEvent.click(within(row(name)).getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
  await waitFor(() => expect(screen.queryByText("sara")).toBeNull());
  expect(row("sam")).toBeTruthy();
});

it("refuses a short password when resetting", async () => {
  h.admin.resetUserPassword.mockResolvedValue(undefined);
  await show();
  fireEvent.click(row("sara"));
  fireEvent.click(await screen.findByRole("button", { name: "Reset password" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("New password"), { target: { value: "short" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Set the new password" }));
  expect(h.admin.resetUserPassword).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("New password"), { target: { value: "long enough 1" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Set the new password" }));
  await waitFor(() => expect(h.admin.resetUserPassword).toHaveBeenCalledWith("sara", "long enough 1"));
  await act(async () => {});
});
