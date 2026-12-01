import { act, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ isAdmin: false }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/space/personas" }));
vi.mock("@/hooks/useAuthStatus", () => ({
  useAuthStatus: () => ({ isAdmin: auth.isAdmin, loading: false }),
}));
vi.mock("@/features/capabilities/useCapabilityCatalog", () => ({
  useCapabilityFilter: () => () => false,
}));
vi.mock("@/lib/workspace-scope", () => ({ scopedUrl: (p: string) => p }));
vi.mock("@/lib/session-api", () => ({ listSessions: vi.fn(async () => [{}, {}, {}]) }));
vi.mock("@/lib/notebook-api", () => ({
  listNotebooks: vi.fn(async () => [{}]),
  listNotebookEntries: vi.fn(async () => ({ total: 42 })),
}));
vi.mock("@/lib/personas-api", () => ({ listPersonas: vi.fn(async () => [{}, {}]) }));
vi.mock("@/features/knowledge/api/catalog", () => ({
  listKnowledgeBases: vi.fn(async () => [{}, {}, {}, {}]),
}));
vi.mock("@/lib/skills-api", () => ({ listSkills: vi.fn(async () => [{}, {}, {}, {}, {}]) }));
vi.mock("@/components/mcp/surface", () => ({
  SPACE_MCP_SURFACE: {},
  loadMcpSurface: vi.fn(async () => ({ servers: { a: {}, b: {} } })),
}));
vi.mock("@/lib/cli-apps-api", () => ({
  getCliApps: vi.fn(async () => ({ apps: [{ granted: true, enabled: true }] })),
}));

import SpaceSideNav from "@/components/space/SpaceSideNav";
import { resetSpaceCountCache } from "@/components/space/SpaceDashboard";
import { personaUsage } from "@/components/space/PersonasSection";
import { sessionModeKey } from "@/components/space/ChatHistoryTable";
import type { StudyCourse } from "@/lib/courses-api";
import type { SessionSummary } from "@/lib/session-api";

afterEach(() => {
  resetSpaceCountCache();
  auth.isAdmin = false;
});

async function renderNav() {
  render(<SpaceSideNav />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

it("shows a live count beside each countable section", async () => {
  await renderNav();
  expect(screen.getByRole("link", { name: /Chat History/ })).toHaveTextContent("3");
  expect(screen.getByRole("link", { name: /Question Bank/ })).toHaveTextContent("42");
  expect(screen.getByRole("link", { name: /Personas/ })).toHaveTextContent("2");
  expect(screen.getByRole("link", { name: /Skills/ })).toHaveTextContent("5");
});

it("hides admin-only sections from learners", async () => {
  await renderNav();
  expect(screen.queryByRole("link", { name: /MCP Services/ })).toBeNull();
  expect(screen.queryByText("Admin only")).toBeNull();
});

it("marks admin-only sections with a lock badge for administrators", async () => {
  auth.isAdmin = true;
  await renderNav();
  const mcp = screen.getByRole("link", { name: /MCP Services/ });
  expect(within(mcp).getByText("Admin only")).toBeInTheDocument();
  // The badge takes the count's place in the narrow rail.
  expect(mcp).not.toHaveTextContent("2");
});

it("treats a subject's default persona as the one in use", () => {
  const usage = personaUsage([
    { id: "a", name: "Calculus", default_persona: "exam-coach", status: "active" },
    { id: "b", name: "Algebra", default_persona: "exam-coach", status: "active" },
    { id: "c", name: "Old", default_persona: "gentle", status: "archived" },
    { id: "d", name: "English", default_persona: "", status: "active" },
  ] as StudyCourse[]);
  expect(Object.fromEntries(usage)).toEqual({ "exam-coach": ["Calculus", "Algebra"] });
});

it("names the mode a conversation was held in", () => {
  const s = (preferences: SessionSummary["preferences"]) =>
    ({ preferences }) as SessionSummary;
  expect(sessionModeKey(s({ workspace_mode: "immersive_reading" }))).toBe("Immersive Reading");
  expect(sessionModeKey(s({ mastery_path_id: "p1" }))).toBe("Mastery Path");
  expect(sessionModeKey(s({ session_kind: "selection_tutor" }))).toBe("Tutor threads");
  expect(sessionModeKey(s({ capability: "deep_question" }))).toBe("Quiz");
  expect(sessionModeKey(s({}))).toBe("Chat");
  expect(sessionModeKey(s({ capability: "chat" }))).toBe("Chat");
});
