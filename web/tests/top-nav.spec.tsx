import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isTopNavActive, MORE_NAV, TOP_NAV } from "@/components/sidebar/nav-entries";

const fixture = vi.hoisted(() => ({
  pathname: "/start",
  llm: true,
  workspaceId: "",
  due: 0,
  select: vi.fn(),
  workspaces: [] as Array<{ workspace_id: string; display_name: string; kind: string; archived: boolean }>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => fixture.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/components/access/CapabilityAccessContext", () => ({
  useCapabilityAccess: () => ({ has: (capability: string) => capability !== "llm" || fixture.llm }),
}));
const auth = vi.hoisted(() => ({ username: "chen", isAdmin: false }));
vi.mock("@/hooks/useAuthStatus", () => ({
  useAuthStatus: () => ({ enabled: true, loading: false, isAdmin: auth.isAdmin }),
}));
vi.mock("@/lib/auth", () => ({
  fetchAuthStatus: () => Promise.resolve({ enabled: true, authenticated: true, username: auth.username, role: "student" }),
  invalidateAuthStatusCache: () => undefined,
}));
vi.mock("@/components/notifications/NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("@/components/sidebar/VersionBadge", () => ({ VersionBadge: () => null }));
vi.mock("@/components/auth/ProfileLink", () => ({ ProfileLink: () => <a href="/profile">My profile</a> }));
vi.mock("@/components/auth/AdminLink", () => ({ AdminLink: () => null }));
vi.mock("@/components/auth/LogoutButton", () => ({ LogoutButton: () => <button type="button">Sign out</button> }));
vi.mock("@/components/UserAvatar", () => ({ UserAvatar: () => <span /> }));
vi.mock("@/hooks/useChatWorkspaces", () => ({ useChatWorkspaces: () => ({ workspaces: fixture.workspaces, error: "" }) }));
vi.mock("@/lib/practice-api", () => ({ getPracticeSummary: () => Promise.resolve({ due: fixture.due }) }));
vi.mock("@/lib/workspace-scope", () => ({
  activeWorkspaceId: () => fixture.workspaceId,
  assetPath: (path: string) => path,
  selectWorkspace: (...args: unknown[]) => fixture.select(...args),
  scopedUrl: (path: string) => path,
  inWorkspace: (path: string) => path,
}));

import TopNav from "@/components/layout/TopNav";

afterEach(() => {
  auth.username = "chen";
  fixture.pathname = "/start";
  fixture.llm = true;
  fixture.workspaceId = "";
  fixture.due = 0;
  fixture.workspaces = [];
  fixture.select.mockReset();
});

const entry = (href: string) => [...TOP_NAV, ...MORE_NAV].find((item) => item.href === href)!;

describe("top navigation routing", () => {
  it("assigns learning sub-areas to their own entries", () => {
    expect(isTopNavActive("/learning", entry("/learning"))).toBe(true);
    expect(isTopNavActive("/learning/mastery/abc", entry("/learning"))).toBe(true);
    expect(isTopNavActive("/courses/42", entry("/learning"))).toBe(true);
    expect(isTopNavActive("/learning/reading/ws1", entry("/learning"))).toBe(false);
    expect(isTopNavActive("/learning/reading/ws1", entry("/learning/reading"))).toBe(true);
    expect(isTopNavActive("/learning/watching", entry("/learning/reading"))).toBe(true);
    expect(isTopNavActive("/learning/practice", entry("/learning/practice"))).toBe(true);
    expect(isTopNavActive("/learning/books/b1", entry("/learning"))).toBe(false);
    expect(isTopNavActive("/learning/books/b1", entry("/learning/books"))).toBe(true);
    expect(isTopNavActive("/", entry("/start"))).toBe(true);
    expect(isTopNavActive("/notebooks/7", entry("/co-writer"))).toBe(true);
  });
});

describe("TopNav", () => {
  it("shows six destinations and marks the current page", async () => {
    fixture.pathname = "/learning/practice";
    render(<TopNav />);
    await screen.findByText("chen");
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    for (const label of ["Home", "Chat", "Learning", "Reading", "Practice", "Learning market"]) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getByRole("link", { name: "Practice" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Learning" })).not.toHaveAttribute("aria-current");
  });

  it("gives administrators an Admin entry next to More, and no one else (2026-12-02)", async () => {
    fixture.pathname = "/admin/review";
    const learner = render(<TopNav />);
    await screen.findByText("chen");
    expect(screen.queryByTestId("top-nav-admin")).toBeNull();
    learner.unmount();
    auth.isAdmin = true;
    try {
      render(<TopNav />);
      const entry = await screen.findByTestId("top-nav-admin");
      expect(entry).toHaveAttribute("href", "/admin/users");
      expect(entry).toHaveAttribute("aria-current", "page");
    } finally {
      auth.isAdmin = false;
    }
  });

  it("opens More with the remaining destinations and labels it after the current one", async () => {
    fixture.pathname = "/calendar";
    render(<TopNav />);
    await screen.findByText("chen");
    const more = screen.getByRole("button", { name: /Calendar/ });
    expect(more).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more);
    const menu = screen.getByRole("menu");
    expect(menu).toHaveTextContent("Partners");
    expect(menu).toHaveTextContent("Knowledge Bases");
    expect(screen.getByRole("link", { name: "Note" })).toHaveAttribute("href", "/co-writer");
  });

  it("locks model features for accounts without model access", async () => {
    fixture.llm = false;
    render(<TopNav />);
    await screen.findByText("chen");
    expect(screen.queryByRole("link", { name: "Chat" })).toBeNull();
    expect(screen.getByText("Chat").closest("[aria-disabled]")).toHaveAttribute("aria-disabled", "true");
  });

  it("puts profile, settings and sign-out in the account menu", async () => {
    render(<TopNav />);
    fireEvent.click(await screen.findByRole("button", { name: "Account menu" }));
    expect(screen.getByRole("link", { name: "My profile" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
});

describe("TopNav workspace and due reviews", () => {
  it("names the active workspace and switches on the same page", async () => {
    fixture.pathname = "/learning/practice";
    fixture.workspaceId = "ws-kaoyan";
    fixture.workspaces = [
      { workspace_id: "ws-kaoyan", display_name: "Kaoyan 2027", kind: "workspace", archived: false },
      { workspace_id: "ws-g10", display_name: "Grade 10", kind: "workspace", archived: false },
    ];
    render(<TopNav />);
    await screen.findByText("chen");
    fireEvent.click(screen.getByRole("button", { name: "Workspace" }));
    expect(screen.getByRole("menuitemradio", { name: /Kaoyan 2027/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Grade 10/ }));
    expect(fixture.select).toHaveBeenCalledWith("ws-g10", "/learning/practice");
  });

  it("hides the switcher without workspaces and shows due reviews only when some are due", async () => {
    fixture.due = 0;
    const view = render(<TopNav />);
    await screen.findByText("chen");
    expect(screen.queryByRole("button", { name: "Workspace" })).toBeNull();
    expect(screen.queryByText(/reviews due/)).toBeNull();
    view.unmount();
    fixture.due = 3;
    render(<TopNav />);
    const chip = await screen.findByRole("link", { name: /reviews due/ });
    expect(chip.getAttribute("href")).toContain("/learning/practice");
  });
});

it("re-reads the account after the profile changes (new avatar without a reload)", async () => {
  render(<TopNav />);
  await screen.findByText("chen");
  auth.username = "chen-renamed";
  window.dispatchEvent(new Event("deeptutor:auth-profile-changed"));
  expect(await screen.findByText("chen-renamed")).toBeInTheDocument();
});
