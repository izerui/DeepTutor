import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isTopNavActive, MORE_NAV, TOP_NAV } from "@/components/sidebar/nav-entries";

const fixture = vi.hoisted(() => ({ pathname: "/start", llm: true }));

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
vi.mock("@/lib/auth", () => ({
  fetchAuthStatus: () => Promise.resolve({ enabled: true, authenticated: true, username: "chen", role: "student" }),
}));
vi.mock("@/components/notifications/NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("@/components/sidebar/VersionBadge", () => ({ VersionBadge: () => null }));
vi.mock("@/components/auth/ProfileLink", () => ({ ProfileLink: () => <a href="/profile">My profile</a> }));
vi.mock("@/components/auth/AdminLink", () => ({ AdminLink: () => null }));
vi.mock("@/components/auth/LogoutButton", () => ({ LogoutButton: () => <button type="button">Sign out</button> }));
vi.mock("@/components/UserAvatar", () => ({ UserAvatar: () => <span /> }));

import TopNav from "@/components/layout/TopNav";

afterEach(() => {
  fixture.pathname = "/start";
  fixture.llm = true;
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
