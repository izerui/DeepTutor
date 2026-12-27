import React from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import KnowledgeHome from "@/components/knowledge/KnowledgeHome";
import KbDocumentsTab, { documentState } from "@/components/knowledge/KbDocumentsTab";
import { kbServerTimeline } from "@/components/knowledge/KbHistoryTab";
import KbSourceTags from "@/components/knowledge/KbSourceTags";
import { estimateRemainingMinutes } from "@/components/knowledge/kbEta";
import { DEFAULT_UPLOAD_POLICY, kbDetailSections, type KnowledgeBase } from "@/lib/knowledge-helpers";

const fixture = vi.hoisted(() => ({
  t: (key: string, values?: Record<string, unknown>) =>
    values ? key.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name])) : key,
  run: { documents: {} as Record<string, { status: string }> },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: fixture.t, i18n: { language: "en" } }) }));
vi.mock("@/features/knowledge/api/files", async (original) => ({
  ...(await original<typeof import("@/features/knowledge/api/files")>()),
  listKnowledgeBaseFiles: async () => [
    { name: "book.pdf", type: "file", size: 2048, modified: 1_700_000_000 },
    { name: "notes", type: "folder" },
    { name: "notes/ch2.md", type: "file", size: 10 },
    { name: "broken.pdf", type: "file", size: 5 },
  ],
}));
vi.mock("@/shared/api/client", async (original) => ({
  ...(await original<typeof import("@/shared/api/client")>()),
  apiFetch: async () => ({ ok: true, json: async () => ({ run: fixture.run }) }),
}));
vi.mock("@/components/knowledge/KbFilePreview", () => ({ default: ({ source }: { source: { filename: string } }) => <div>Reading {source.filename}</div> }));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => ({ isAdmin: false }) }));

afterEach(cleanup);

it("estimates the time left from the task's start and percent, and stays quiet without data", () => {
  const start = Date.parse("2026-12-01T10:00:00Z");
  const progress = { started_at: "2026-12-01T10:00:00Z", progress_percent: 25 };
  // 5 minutes for 25 % → 15 more minutes.
  expect(estimateRemainingMinutes(progress, start + 5 * 60_000)).toBe(15);
  expect(estimateRemainingMinutes({ progress_percent: 25 }, start + 5 * 60_000)).toBeNull();
  expect(estimateRemainingMinutes({ ...progress, progress_percent: 1 }, start + 5 * 60_000)).toBeNull();
  expect(estimateRemainingMinutes(progress, start + 5_000)).toBeNull();
  expect(estimateRemainingMinutes({ ...progress, progress_percent: 99 }, start + 60_000)).toBe(1);
});

it("maps durable run states to the table's document states", () => {
  expect(documentState("completed", false)).toBe("indexed");
  expect(documentState("embedding", true)).toBe("indexing");
  expect(documentState("pending", true)).toBe("queued");
  expect(documentState("failed", true)).toBe("failed");
  expect(documentState("excluded", true)).toBe("skipped");
  expect(documentState(undefined, true)).toBe("indexed");
  expect(documentState(undefined, false)).toBeNull();
});

it("orders the detail tabs as documents, trying it, versions, history, task log, overview, then sources", () => {
  expect(kbDetailSections({ name: "Papers", statistics: { rag_provider: "llamaindex" } })).toEqual([
    "files", "try", "versions", "history", "logs", "settings", "add", "github", "web",
  ]);
  expect(kbDetailSections({ name: "Shared", read_only: true })).toEqual([
    "files", "try", "versions", "history", "logs", "settings",
  ]);
});

it("labels where a knowledge base comes from and who can see it", () => {
  const { rerender } = render(
    <KbSourceTags kb={{ name: "bio", is_default: true, read_only: true, visibility: "public", provenance: { kind: "shared", name: "tina" } }} />,
  );
  expect(screen.getByText("Default")).toBeInTheDocument();
  expect(screen.getByText("Published by tina")).toBeInTheDocument();
  expect(screen.getByTestId("kb-tag-readonly")).toHaveTextContent("From the learning market · read-only");
  expect(screen.getByTestId("kb-tag-visibility")).toHaveTextContent("Public");
  rerender(<KbSourceTags kb={{ name: "mine", visibility: "private", provenance: { kind: "own", name: "" } }} />);
  expect(screen.queryByTestId("kb-tag-readonly")).toBeNull();
  expect(screen.getByTestId("kb-tag-visibility")).toHaveTextContent("Private");
});

it("builds the server timeline newest first", () => {
  const items = kbServerTimeline(
    {
      name: "kb",
      metadata: { created_at: "2026-11-01T10:00:00", last_indexed_at: "2026-11-20T10:00:00", last_indexed_action: "upload", last_indexed_count: 3 },
      statistics: { index_versions: [{ version: "v2", created_at: "2026-11-10T10:00:00", ready: true, provider: "lightrag" }] },
    },
    fixture.t,
  );
  expect(items.map((item) => item.title)).toEqual([
    "Last indexing run", "Index version v2 built", "Knowledge base created",
  ]);
  expect(items[0].detail).toBe("Documents added · 3 documents");
});

it("estimates the time left beside a running knowledge base, and lists the outside sources with the engines", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse("2026-12-01T10:10:00Z"));
  try {
    const running: KnowledgeBase = {
      name: "waikan",
      status: "processing",
      progress: { stage: "processing_documents", progress_percent: 50, started_at: "2026-12-01T10:00:00Z" },
    };
    const onOpenSource = vi.fn();
    const common = { kbs: [running], providers: [], onOpenKb: vi.fn(), onOpenSource, onSectionChange: vi.fn() };
    const { rerender } = render(<KnowledgeHome {...common} activeSection="knowledge-bases" />);
    expect(screen.getByTestId("kb-eta")).toHaveTextContent("About 10 min left");
    rerender(<KnowledgeHome {...common} activeSection="knowledge-engines" />);
    const rows = screen.getAllByTestId("engine-row");
    expect(rows.map((row) => row.textContent)).toEqual([expect.stringContaining("MarginNote 4"), expect.stringContaining("Kiwix / ZIM")]);
    expect(rows.every((row) => row.textContent?.includes("Not connected"))).toBe(true);
    fireEvent.click(rows[1]);
    fireEvent.click(screen.getByRole("button", { name: "Connect archive" }));
    expect(onOpenSource).toHaveBeenCalledWith("kiwix");
  } finally {
    vi.useRealTimers();
  }
});

it("lists documents in a table with type, size and per-file state, and uploads from the drop zone", async () => {
  fixture.run = { documents: { "broken.pdf": { status: "failed" }, "book.pdf": { status: "completed" } } };
  const onUpload = vi.fn(async () => {});
  await act(async () => {
    render(
      <KbDocumentsTab
        kb={{ name: "kb", status: "ready", statistics: { rag_provider: "llamaindex" } }}
        uploadPolicy={DEFAULT_UPLOAD_POLICY}
        onUpload={onUpload}
      />,
    );
  });
  const table = await screen.findByRole("table", { name: "Documents" });
  const row = within(table).getByText("broken.pdf").closest("tr")!;
  expect(within(row).getByText("PDF")).toBeInTheDocument();
  expect(within(row).getByText("Failed")).toBeInTheDocument();
  const bookRow = within(table).getByText("book.pdf").closest("tr")!;
  expect(within(bookRow).getByText("2.0 KB")).toBeInTheDocument();
  expect(within(bookRow).getByText("Indexed")).toBeInTheDocument();
  // Folders group their files.
  expect(within(table).getByText(/^notes · 1 documents$/)).toBeInTheDocument();
  expect(within(table).getByText("ch2.md")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search documents" }), { target: { value: "zzz" } });
  expect(await screen.findByText("Nothing matches these conditions.")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search documents" }), { target: { value: "" } });
  await screen.findByRole("table", { name: "Documents" });

  const input = screen.getByTestId("kb-docs-dropzone").querySelector('input[type="file"]:not([webkitdirectory])') as HTMLInputElement;
  const file = new File(["hello"], "extra.md", { type: "text/markdown" });
  fireEvent.change(input, { target: { files: [file] } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
  });
  expect(onUpload).toHaveBeenCalledWith([file]);

  fireEvent.click(within(screen.getByRole("table", { name: "Documents" })).getByText("book.pdf"));
  fireEvent.click(screen.getByRole("button", { name: "Read it" }));
  expect(screen.getByText("Reading book.pdf")).toBeInTheDocument();
});
