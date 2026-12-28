import React from "react";
import { act, fireEvent, render as mount, screen, within } from "@testing-library/react";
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
import { PageHeader } from "@/components/layout/PageHeader";

/** Mounts and lets the account load, so its state lands inside act(). */
async function render(ui: React.ReactElement) {
  const view = mount(ui);
  await act(async () => {});
  return view;
}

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
  it("gives every route one owner, and sibling pages the area they belong to", async () => {
    expect(destinationFor("/")?.key).toBe("desk");
    expect(destinationFor("/learning")?.key).toBe("learning");
    expect(destinationFor("/learning/mastery/abc")?.key).toBe("mastery");
    expect(destinationFor("/learning/books/b1")?.key).toBe("books");
    expect(destinationFor("/learning/watching")?.key).toBe("reading");
    expect(destinationFor("/notebooks/7")?.key).toBe("notebooks");
    expect(areaFor("/notebooks/7")?.key).toBe("library");
    expect(areaFor("/learning/reading/ws1")?.key).toBe("library");
    expect(areaFor("/learning/books/b1")?.key).toBe("learning");
    expect(areaFor("/reports")?.key).toBe("mine");
    expect(areaFor("/tasks")?.key).toBe("learning");
    expect(areaFor("/courses/42")?.key).toBe("learning");
    expect(areaFor("/practice-sets")?.key).toBe("practice");
    expect(areaFor("/partners")?.key).toBe("chat");
    expect(areaFor("/kanban")?.key).toBe("calendar");
  });

  it("folds the shell only for level-three work", async () => {
    expect(isWorkspacePath("/chat/s1")).toBe(true);
    expect(isWorkspacePath("/learning/reading/ws1")).toBe(true);
    expect(isWorkspacePath("/learning/reading/materials")).toBe(false);
    expect(isWorkspacePath("/partners/new")).toBe(false);
    expect(isWorkspacePath("/chat")).toBe(false);
    expect(isWorkspacePath("/learning/practice")).toBe(false);
  });

  it("lists each destination once across the rail; the phone shows its first group", async () => {
    const keys = RAIL_GROUPS.flatMap((group) => group.items);
    expect(new Set(keys).size).toBe(keys.length);
    expect(MOBILE_TABS).toEqual(["desk", "learning", "practice", "chat", "library"]);
  });
});

describe("AppRail", () => {
  it("shows one entry per thing to do, in groups, and marks the current area", async () => {
    fixture.pathname = "/practice-sets";
    await render(<AppRail compact={false} canExpand />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Today", "My learning", "Mistake book", "Ask the tutor", "Library", "Learning market", "Calendar", "What I made",
    ]);
    expect(within(nav).getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["Study", "Discover", "Plan ahead", "Author"]);
    expect(screen.getByRole("link", { name: "Mistake book" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "My learning" })).not.toHaveAttribute("aria-current");
  });

  it("gives administrators the platform entry, and no one else (2026-12-02)", async () => {
    fixture.pathname = "/admin/review";
    const learner = await render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("link", { name: "Platform admin" })).toBeNull();
    learner.unmount();
    auth.isAdmin = true;
    await render(<AppRail compact={false} canExpand />);
    const entry = screen.getByRole("link", { name: "Platform admin" });
    expect(entry).toHaveAttribute("href", "/admin/users");
    expect(entry).toHaveAttribute("aria-current", "page");
  });

  it("without AI locks only what has nothing else to offer, and opens the other areas on a page that works", async () => {
    fixture.llm = false;
    await render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("link", { name: "Ask the tutor" })).toBeNull();
    expect(screen.getByText("Ask the tutor").closest("[aria-disabled]")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "My learning" })).toHaveAttribute("href", "/tasks");
    expect(screen.getByRole("link", { name: "Library" })).toHaveAttribute("href", "/notebooks");
    expect(screen.getByRole("link", { name: "Learning market" })).toBeInTheDocument();
    // One note explains every lock, instead of a tooltip per entry.
    expect(screen.getAllByTestId("rail-locked-note")).toHaveLength(1);
    expect(screen.getByRole("note")).toHaveTextContent("AI features are not on yet");
  });

  it("shows no lock note when every entry is open, or when the rail is folded", async () => {
    const open = await render(<AppRail compact={false} canExpand />);
    expect(screen.queryByTestId("rail-locked-note")).toBeNull();
    open.unmount();
    fixture.llm = false;
    await render(<AppRail compact canExpand />);
    expect(screen.queryByTestId("rail-locked-note")).toBeNull();
  });

  it("names the active workspace and switches on the same page", async () => {
    fixture.pathname = "/learning/practice";
    fixture.workspaceId = "ws-kaoyan";
    fixture.workspaces = [
      { workspace_id: "ws-kaoyan", display_name: "Kaoyan 2027", kind: "workspace", archived: false },
      { workspace_id: "ws-g10", display_name: "Grade 10", kind: "workspace", archived: false },
    ];
    await render(<AppRail compact={false} canExpand />);
    fireEvent.click(screen.getByRole("button", { name: "Workspace: Kaoyan 2027" }));
    expect(screen.getByRole("menuitemradio", { name: /Kaoyan 2027/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Grade 10/ }));
    expect(fixture.select).toHaveBeenCalledWith("ws-g10", "/learning/practice");
  });

  it("hides the switcher without workspaces and badges practice only when reviews are due", async () => {
    const view = await render(<AppRail compact={false} canExpand />);
    expect(screen.queryByRole("button", { name: /Workspace/ })).toBeNull();
    expect(screen.queryByLabelText(/reviews due/)).toBeNull();
    view.unmount();
    fixture.due = 3;
    await render(<AppRail compact={false} canExpand />);
    const badge = await screen.findByLabelText("3 reviews due");
    expect(badge.closest("a")).toHaveAttribute("href", expect.stringContaining("/learning/practice"));
  });
});

// docs/design/spec/navigation-and-layout.md: an area's pages are tabs under one title.
describe("area tabs", () => {
  it("titles every page of an area with the area and marks the current tab", async () => {
    fixture.pathname = "/learning/books";
    await render(<PageHeader title="Books" description="Read a book" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("My learning");
    const tabs = screen.getByRole("navigation", { name: "My learning" });
    expect(within(tabs).getAllByRole("link").map((link) => link.textContent)).toEqual(["All", "Courses", "Mastery Path", "Books", "By subject"]);
    expect(within(tabs).getByRole("link", { name: "Books" })).toHaveAttribute("aria-current", "page");
  });

  it("leaves out the pages an account cannot open", async () => {
    fixture.llm = false;
    fixture.pathname = "/tasks";
    await render(<PageHeader title="My courses" />);
    const tabs = screen.getByRole("navigation", { name: "My learning" });
    expect(within(tabs).getAllByRole("link").map((link) => link.textContent)).toEqual(["Courses", "By subject"]);
  });

  it("keeps a deeper page's own title", async () => {
    fixture.pathname = "/learning/books/b1";
    await render(<PageHeader title="Linear algebra" description="Matrices as maps" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Linear algebra");
    expect(screen.getByText("Matrices as maps")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});

describe("AccountMenu", () => {
  it("puts profile, personal places and sign-out in the account menu", async () => {
    await render(<AccountMenu />);
    fireEvent.click(await screen.findByRole("button", { name: "Account menu" }));
    const menu = screen.getByRole("group", { name: "Account menu" });
    expect(within(menu).getByRole("link", { name: "My profile" })).toBeInTheDocument();
    expect(within(menu).getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
    expect(within(menu).getByRole("link", { name: "Learning Space" })).toBeInTheDocument();
    expect(within(menu).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("re-reads the account after the profile changes (new avatar without a reload)", async () => {
    await render(<AccountMenu />);
    await screen.findByText("chen");
    auth.username = "chen-renamed";
    window.dispatchEvent(new Event("deeptutor:auth-profile-changed"));
    expect(await screen.findByText("chen-renamed")).toBeInTheDocument();
  });
});
