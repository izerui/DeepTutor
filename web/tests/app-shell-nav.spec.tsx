import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { areaFor, destinationFor, isWorkspacePath, MOBILE_TABS, RAIL_GROUPS } from "@/components/layout/nav-model";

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
vi.mock("next/link", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/link")>();
  return { ...actual, useLinkStatus: () => ({ pending: false }) };
});
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string, values?: Record<string, unknown>) => (values?.count != null ? key.replace("{{count}}", String(values.count)) : key) }),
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
vi.mock("@/components/sidebar/VersionBadge", () => ({ VersionBadge: () => null }));
vi.mock("@/components/ThemeControls", () => ({ ThemePicker: () => null }));
vi.mock("@/components/auth/ProfileLink", () => ({ ProfileLink: () => <a href="/profile">My profile</a> }));
vi.mock("@/components/auth/LogoutButton", () => ({ LogoutButton: () => <button type="button">Sign out</button> }));
vi.mock("@/components/UserAvatar", () => ({ UserAvatar: ({ username }: { username: string }) => <span>{username}</span> }));
vi.mock("@/hooks/useChatWorkspaces", () => ({ useChatWorkspaces: () => ({ workspaces: fixture.workspaces, error: "" }) }));
vi.mock("@/lib/practice-api", () => ({ getPracticeSummary: () => Promise.resolve({ due: fixture.due }) }));
vi.mock("@/lib/workspace-scope", () => ({
  activeWorkspaceId: () => fixture.workspaceId,
  assetPath: (path: string) => path,
  selectWorkspace: (...args: unknown[]) => fixture.select(...args),
  scopedUrl: (path: string) => path,
  inWorkspace: (path: string) => path,
}));

import { AccountMenu } from "@/components/layout/AccountMenu";
import { AppRail } from "@/components/layout/AppRail";

afterEach(() => {
  auth.username = "chen";
  auth.isAdmin = false;
  fixture.pathname = "/start";
  fixture.llm = true;
  fixture.workspaceId = "";
  fixture.due = 0;
  fixture.workspaces = [];
  fixture.select.mockReset();
});

describe("navigation model", () => {
  it("gives every route one owner, and sibling pages the area they belong to", () => {
    expect(destinationFor("/")?.key).toBe("desk");
    expect(destinationFor("/learning")?.key).toBe("learning");
    expect(destinationFor("/learning/mastery/abc")?.key).toBe("mastery");
    expect(destinationFor("/learning/books/b1")?.key).toBe("books");
    expect(destinationFor("/learning/watching")?.key).toBe("reading");
    expect(destinationFor("/notebooks/7")?.key).toBe("notes");
    expect(areaFor("/tasks")?.key).toBe("learning");
    expect(areaFor("/courses/42")?.key).toBe("learning");
    expect(areaFor("/practice-sets")?.key).toBe("practice");
    expect(areaFor("/partners")?.key).toBe("chat");
    expect(areaFor("/kanban")?.key).toBe("calendar");
  });

  it("folds the shell only for level-three work", () => {
    expect(isWorkspacePath("/chat/s1")).toBe(true);
    expect(isWorkspacePath("/learning/reading/ws1")).toBe(true);
    expect(isWorkspacePath("/learning/reading/materials")).toBe(false);
    expect(isWorkspacePath("/partners/new")).toBe(false);
    expect(isWorkspacePath("/chat")).toBe(false);
    expect(isWorkspacePath("/learning/practice")).toBe(false);
  });

  it("lists each destination once across the rail and keeps four phone tabs", () => {
    const keys = RAIL_GROUPS.flatMap((group) => group.items);
    expect(new Set(keys).size).toBe(keys.length);
    expect(MOBILE_TABS).toEqual(["desk", "learning", "chat", "market"]);
  });
});

describe("AppRail", () => {
  it("shows the three groups and marks the current area", () => {
    fixture.pathname = "/practice-sets";
    render(<AppRail compact={false} canExpand />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    for (const label of ["Study desk", "My learning", "Learning market", "Books", "Mastery Path", "Practice", "Immersive Reading", "Notes area", "Knowledge Bases"]) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getByRole("link", { name: "Practice" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "My learning" })).not.toHaveAttribute("aria-current");
  });

  it("gives administrators the platform entry, and no one else (2026-12-02)", () => {
    fixture.pathname = "/admin/review";
    const learner = render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("link", { name: "Admin" })).toBeNull();
    learner.unmount();
    auth.isAdmin = true;
    render(<AppRail compact={false} canExpand />);
    const entry = screen.getByRole("link", { name: "Admin" });
    expect(entry).toHaveAttribute("href", "/admin/users");
    expect(entry).toHaveAttribute("aria-current", "page");
  });

  it("locks model features for accounts without model access", () => {
    fixture.llm = false;
    render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("link", { name: "Books" })).toBeNull();
    expect(screen.getByText("Books").closest("[aria-disabled]")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "Learning market" })).toBeInTheDocument();
    // One note explains every lock, instead of a tooltip per entry.
    expect(screen.getAllByTestId("rail-locked-note")).toHaveLength(1);
    expect(screen.getByRole("note")).toHaveTextContent("AI features are not on yet");
  });

  it("shows no lock note when every entry is open, or when the rail is folded", () => {
    const open = render(<AppRail compact={false} canExpand />);
    expect(screen.queryByTestId("rail-locked-note")).toBeNull();
    open.unmount();
    fixture.llm = false;
    render(<AppRail compact canExpand />);
    expect(screen.queryByTestId("rail-locked-note")).toBeNull();
  });

  it("names the active workspace and switches on the same page", () => {
    fixture.pathname = "/learning/practice";
    fixture.workspaceId = "ws-kaoyan";
    fixture.workspaces = [
      { workspace_id: "ws-kaoyan", display_name: "Kaoyan 2027", kind: "workspace", archived: false },
      { workspace_id: "ws-g10", display_name: "Grade 10", kind: "workspace", archived: false },
    ];
    render(<AppRail compact={false} canExpand />);
    fireEvent.click(screen.getByRole("button", { name: "Workspace: Kaoyan 2027" }));
    expect(screen.getByRole("menuitemradio", { name: /Kaoyan 2027/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Grade 10/ }));
    expect(fixture.select).toHaveBeenCalledWith("ws-g10", "/learning/practice");
  });

  it("hides the switcher without workspaces and badges practice only when reviews are due", async () => {
    const view = render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("button", { name: /Workspace/ })).toBeNull();
    expect(screen.queryByLabelText(/reviews due/)).toBeNull();
    view.unmount();
    fixture.due = 3;
    render(<AppRail compact={false} canExpand />);
    const badge = await screen.findByLabelText("3 reviews due");
    expect(badge.closest("a")).toHaveAttribute("href", expect.stringContaining("/learning/practice"));
  });
});

// Decision 2026-12-22 (prototype option C): an area's pages open under it in the
// rail; the header names where you are and no longer lists siblings beside it.
describe("rail children", () => {
  it("opens My learning's pages under it while you are there, the current one marked", () => {
    fixture.pathname = "/tasks";
    render(<AppRail compact={false} canExpand />);
    const kids = screen.getByTestId("rail-children-learning");
    for (const label of ["Overview", "My courses", "My subjects", "Learning reports"]) expect(kids).toHaveTextContent(label);
    expect(within(kids).getByRole("link", { name: "My courses" })).toHaveAttribute("aria-current", "page");
    expect(within(kids).getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "My learning" })).not.toHaveAttribute("aria-current");
  });

  it("keeps them folded elsewhere and in the icon rail", () => {
    fixture.pathname = "/start";
    const elsewhere = render(<AppRail compact={false} canExpand />);
    expect(screen.queryByTestId("rail-children-learning")).toBeNull();
    elsewhere.unmount();
    fixture.pathname = "/tasks";
    render(<AppRail compact canExpand />);
    expect(screen.queryByTestId("rail-children-learning")).toBeNull();
  });

  it("keeps the pages that need no AI reachable when My learning is locked", () => {
    fixture.llm = false;
    fixture.pathname = "/start";
    render(<AppRail compact={false} canExpand />);
    const kids = screen.getByTestId("rail-children-learning");
    expect(within(kids).queryByText("Overview")).toBeNull();
    expect(within(kids).getByRole("link", { name: "My subjects" })).toHaveAttribute("href", "/courses");
  });
});

describe("AccountMenu", () => {
  it("puts profile, personal places and sign-out in the account menu", async () => {
    render(<AccountMenu />);
    fireEvent.click(await screen.findByRole("button", { name: "Account menu" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("link", { name: "My profile" })).toBeInTheDocument();
    expect(within(menu).getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    expect(within(menu).getByRole("link", { name: "Learning Space" })).toBeInTheDocument();
    expect(within(menu).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("re-reads the account after the profile changes (new avatar without a reload)", async () => {
    render(<AccountMenu />);
    await screen.findByText("chen");
    auth.username = "chen-renamed";
    window.dispatchEvent(new Event("deeptutor:auth-profile-changed"));
    expect(await screen.findByText("chen-renamed")).toBeInTheDocument();
  });
});
