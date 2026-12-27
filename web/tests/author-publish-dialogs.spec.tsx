import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import type { MasteryTopic } from "@/lib/learning-api";
import type { PublishPreview, AuthorTemplate } from "@/lib/teaching-api";

const api = vi.hoisted(() => ({
  registerAuthorTemplate: vi.fn(),
  previewPublish: vi.fn(),
  publishTemplate: vi.fn(),
  archiveTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
}));

// Platform batch 1: the market listing has its own fetches and its own spec.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/learning/mastery", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/catalog/ListingPanel", () => ({
  ListingPanel: ({ kind, itemId }: { kind: string; itemId: string }) => <div data-testid="listing-panel">{`${kind}:${itemId}`}</div>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "en" },
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/{{(\w+)}}/g, (_match, name: string) => String(values?.[name] ?? "")),
  }),
}));

vi.mock("@/lib/teaching-api", async (original) => ({
  ...(await original<typeof import("@/lib/teaching-api")>()),
  ...api,
}));

import { TeachingApiError } from "@/lib/teaching-api";
import { PublishTemplateDialog } from "@/components/space/learning/PublishTemplateDialog";
import { ManagePathDialog } from "@/components/space/learning/ManagePathDialog";
import { TopicAtlas } from "@/components/space/learning/TopicAtlas";

function template(overrides: Partial<AuthorTemplate> = {}): AuthorTemplate {
  return {
    id: "tpl_1",
    owner_user_id: "u_tina",
    owner_name: "tina",
    is_owner: true,
    title: "Waves",
    description: "",
    status: "draft",
    current_revision: 0,
    draft_path_id: "topic_waves",
    draft_workspace_id: "",
    assigned_count: 0,
    materials_unavailable: [],
    created_at: 0,
    updated_at: 0,
    ...overrides,
  };
}

function topic(pathId = "topic_waves"): MasteryTopic {
  return {
    path_id: pathId,
    name: `Path ${pathId}`,
    content_workspace_id: "",
    sources: [
      { id: "s_book", kind: "book", source_id: "book:bk_tom", label: "Tom's notes" },
      { id: "s_notes", kind: "notebook", source_id: "nb", label: "My notes" },
    ],
  } as unknown as MasteryTopic;
}

function preview(overrides: Partial<PublishPreview> = {}): PublishPreview {
  return {
    template: template(),
    draft_revision: 3,
    outline_issues: [],
    source_issues: [],
    private_kbs: [
      { kb_id: "kb_1", name: "Answers", default: "make_public", via: "", via_name: "" },
    ],
    private_books: [{ book_id: "bk_1", name: "Waves book", default: "make_public" }],
    books: [],
    changes: { first_publish: true, items: [], removed: [] },
    module_count: 1,
    knowledge_point_count: 2,
    affected_students: 0,
    can_publish: true,
    ...overrides,
  };
}

beforeEach(() => {
  for (const mock of Object.values(api)) mock.mockReset();
  api.registerAuthorTemplate.mockResolvedValue(template());
});

it("registers a first publish, defaults private materials to public and sends the choices", async () => {
  api.previewPublish.mockResolvedValue(preview());
  api.publishTemplate.mockResolvedValue({
    template: template({ current_revision: 1, status: "published" }),
    revision: 1,
    affected_students: 1,
    warnings: [],
  });
  const published = vi.fn();
  render(
    <PublishTemplateDialog
      topic={topic()}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onPublished={published}
    />,
  );
  const book = await screen.findByRole("group", { name: "Waves book" });
  expect(within(book).getByRole("radio", { name: "Make the book public" })).toBeChecked();
  const kb = screen.getByRole("group", { name: "Answers" });
  fireEvent.click(within(kb).getByRole("radio", { name: "Readable through this path only" }));
  // Platform batch 1 §4.4: no learners to pick; the path is for the market.
  expect(screen.queryByRole("checkbox", { name: "sara" })).toBeNull();
  expect(api.registerAuthorTemplate).toHaveBeenCalledWith("topic_waves", "");
  expect(screen.queryByText("What changed")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Publish" }));
  await waitFor(() => expect(published).toHaveBeenCalled());
  expect(api.publishTemplate).toHaveBeenCalledWith("tpl_1", {
    draft_revision: 3,
    kp_decisions: {},
    kb_choices: { kb_1: "reference_only" },
    book_choices: { bk_1: "make_public" },
  });
});

it("localizes blocking source issues by code and keeps publishing disabled", async () => {
  api.previewPublish.mockResolvedValue(
    preview({
      can_publish: false,
      private_kbs: [],
      private_books: [],
      source_issues: [
        { source_id: "s_notes", label: "My notes", code: "personal_source", message: "EN text" },
        { source_id: "s_book", label: "Tom's notes", code: "not_shareable", message: "EN text" },
      ],
    }),
  );
  render(
    <PublishTemplateDialog
      topic={topic()}
      template={template()}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onPublished={vi.fn()}
    />,
  );
  expect(await screen.findByText(/My notes is a personal source/)).toBeVisible();
  expect(screen.getByText("Tom's notes is someone else's private book, or cannot be shared.")).toBeVisible();
  expect(screen.queryByText("EN text")).toBeNull();
  expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
  expect(api.registerAuthorTemplate).not.toHaveBeenCalled();
});

it("drops a slow preview of a topic the dialog no longer shows", async () => {
  let resolveFirst!: (value: PublishPreview) => void;
  api.previewPublish
    .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
    .mockResolvedValueOnce(preview({ private_books: [] }));
  const props = { returnFocusRef: createRef<HTMLElement>(), onClose: vi.fn(), onPublished: vi.fn() };
  const { rerender } = render(
    <PublishTemplateDialog {...props} topic={topic("a")} template={template({ id: "tpl_a" })} />,
  );
  rerender(<PublishTemplateDialog {...props} topic={topic("b")} template={template({ id: "tpl_b" })} />);
  await screen.findByRole("group", { name: "Answers" });
  await act(async () => resolveFirst(preview()));
  expect(screen.queryByRole("group", { name: "Waves book" })).toBeNull();
});

it("shows an update's change list with per-point decisions and the affected learners", async () => {
  api.previewPublish.mockResolvedValue(
    preview({
      private_kbs: [],
      private_books: [],
      affected_students: 2,
      changes: {
        first_publish: false,
        items: [
          { kp_id: "kp_l", name: "Limits", status: "kept", suggested: "unchanged", from_id: "", from_name: "", reason: "" },
          { kp_id: "kp_r", name: "Derivative rules", status: "new", suggested: "added", from_id: "", from_name: "", reason: "" },
        ],
        removed: [{ kp_id: "kp_d", name: "Derivatives" }],
      },
    }),
  );
  api.publishTemplate.mockResolvedValue({
    template: template({ current_revision: 2 }),
    revision: 2,
    affected_students: 2,
    warnings: [{ step: "assignments", message: "store busy" }],
  });
  const published = vi.fn();
  render(
    <PublishTemplateDialog
      topic={topic()}
      template={template({ current_revision: 1, status: "published" })}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onPublished={published}
    />,
  );
  // Flush the multi-step async chain: registerAuthorTemplate → previewPublish → setState.
  // Two act flushes drain the sequential microtask chains so the dialog exits
  // its loading state without relying on polling under jsdom concurrency.
  await act(async () => {});
  await act(async () => {});
  expect(screen.getByRole("heading", { name: "Publish update" })).toBeVisible();
  expect(screen.getByText("2 learners will get this update the next time they study")).toBeVisible();
  expect(screen.getByText("Removed: Derivatives")).toBeVisible();
  fireEvent.change(screen.getByRole("combobox", { name: "Derivative rules" }), {
    target: { value: "reworded:kp_d" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Publish" }));
  // Flush the publishTemplate mock resolution and the resulting state update.
  await act(async () => {});
  // Publication succeeded with a post-version warning: said explicitly, then closed by the author.
  expect(screen.getByText("Published, but some steps need attention")).toBeVisible();
  expect(screen.getByText("Updating the path's learners did not complete.")).toBeVisible();
  expect(published).not.toHaveBeenCalled();
  expect(api.publishTemplate.mock.calls[0][1].kp_decisions).toEqual({
    kp_l: { kind: "unchanged" },
    kp_r: { kind: "reworded", from_id: "kp_d" },
  });
  fireEvent.click(screen.getAllByRole("button", { name: "Close" }).at(-1)!);
  expect(published).toHaveBeenCalled();
});

it("reports a publish that stopped at a step, localized, with what already completed", async () => {
  api.previewPublish.mockResolvedValue(preview());
  api.publishTemplate.mockRejectedValue(
    new TeachingApiError("{}", 422, {
      outline_issues: [],
      source_issues: [{ source_id: "", label: "make_public:kb:kb_1", code: "publish_step_failed", message: "EN" }],
      failed_step: "make_public:kb:kb_1",
      completed_steps: ["documents"],
    }),
  );
  render(
    <PublishTemplateDialog
      topic={topic()}
      template={template()}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onPublished={vi.fn()}
    />,
  );
  await screen.findByRole("group", { name: "Answers" });
  fireEvent.click(screen.getByRole("button", { name: "Publish" }));
  expect(await screen.findByText(/It stopped at: Making the knowledge base Answers public/)).toBeVisible();
  expect(screen.getByText("Already done before it stopped: Registering the cited documents")).toBeVisible();
  expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Check again" })).toBeEnabled();
});

it("manages a path: no learner list, list in the market and archive behind a confirmation", async () => {
  api.archiveTemplate.mockResolvedValue(template({ status: "archived" }));
  const changed = vi.fn();
  const close = vi.fn();
  render(
    <ManagePathDialog
      template={template({ status: "published", current_revision: 1, is_owner: true, assigned_count: 1 })}
      returnFocusRef={createRef()}
      onClose={close}
      onChanged={changed}
    />,
  );
  // The account's role is read once; let it settle.
  await act(async () => {});
  // Spec 2026-11-05 §1.2: nobody is added or removed by hand; the listing is the way in.
  expect(screen.queryByRole("list", { name: "Students" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Remove access/ })).toBeNull();
  expect(screen.queryByRole("button", { name: "Assign students" })).toBeNull();
  expect(screen.getByTestId("listing-panel").textContent).toBe("mastery_path:tpl_1");
  fireEvent.click(screen.getByRole("button", { name: "Archive" }));
  expect(api.archiveTemplate).not.toHaveBeenCalled();
  const confirm = await screen.findByRole("alertdialog");
  fireEvent.click(within(confirm).getByRole("button", { name: "Archive" }));
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(api.archiveTemplate).toHaveBeenCalledWith("tpl_1");
  expect(changed).toHaveBeenCalledTimes(1);
});

it("lets an administrator withdraw another author's path but not list it", async () => {
  render(
    <ManagePathDialog
      template={template({ status: "published", current_revision: 1, is_owner: false })}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onChanged={vi.fn()}
    />,
  );
  await act(async () => {});
  expect(screen.queryByTestId("listing-panel")).toBeNull();
  expect(screen.queryByRole("button", { name: /Remove access/ })).toBeNull();
  expect(screen.getByRole("button", { name: "Archive" })).toBeVisible();
});

it("offers publishing only on an own path; other authors' paths are manage-only with a reason", () => {
  const onManage = vi.fn();
  const onPublish = vi.fn();
  render(
    <TopicAtlas
      topics={[{ ...topic(), metadata: { status: "active", goal: "", description: "" }, reviews: [], updated_at: 1, map: { complete: false, due_reviews: 0, counts: { mastered: 0, learning: 0, new: 1, total: 1 }, modules: [] } } as unknown as MasteryTopic]} loading={false} error={null} onRetry={vi.fn()}
      authorTemplates={[template({ current_revision: 2, assigned_count: 3, status: "published" })]}
      unlistedTemplates={[template({ id: "tpl_tom", is_owner: false, owner_name: "tom", title: "Optics" })]}
      onPublish={onPublish} onManage={onManage}
    />,
  );
  expect(screen.getByText(/Published v2/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Publish update" }));
  expect(onPublish).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getAllByTestId("mastery-row")[1]);
  expect(screen.queryByRole("button", { name: /Publish/ })).toBeNull();
  expect(screen.getByText(/Only tom can edit and publish this path/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Manage path" }));
  expect(onManage.mock.calls[0][0].id).toBe("tpl_tom");
});

it("keeps the author's material and change choices when checking again", async () => {
  const blockedDetail = new TeachingApiError("{}", 422, {
    outline_issues: [],
    source_issues: [{ source_id: "s_notes", label: "My notes", code: "personal_source", message: "EN" }],
  });
  const update = (overrides: Partial<PublishPreview> = {}) =>
    preview({
      changes: {
        first_publish: false,
        items: [
          { kp_id: "kp_l", name: "Limits", status: "kept", suggested: "unchanged", from_id: "", from_name: "", reason: "" },
          { kp_id: "kp_r", name: "Derivative rules", status: "new", suggested: "added", from_id: "", from_name: "", reason: "" },
        ],
        removed: [{ kp_id: "kp_d", name: "Derivatives" }],
      },
      ...overrides,
    });
  api.previewPublish
    .mockResolvedValueOnce(update())
    .mockResolvedValueOnce(
      update({
        // kb_2 is new since the first check; bk_1 is no longer cited.
        private_kbs: [
          { kb_id: "kb_1", name: "Answers", default: "make_public", via: "", via_name: "" },
          { kb_id: "kb_2", name: "Drafts", default: "make_public", via: "", via_name: "" },
        ],
        private_books: [],
      }),
    );
  api.publishTemplate.mockRejectedValueOnce(blockedDetail).mockResolvedValueOnce({
    template: template({ current_revision: 2 }),
    revision: 2,
    affected_students: 0,
    warnings: [],
  });
  const published = vi.fn();
  render(
    <PublishTemplateDialog
      topic={topic()}
      template={template({ current_revision: 1, status: "published" })}
      returnFocusRef={createRef()}
      onClose={vi.fn()}
      onPublished={published}
    />,
  );
  const kb = await screen.findByRole("group", { name: "Answers" });
  fireEvent.click(within(kb).getByRole("radio", { name: "Readable through this path only" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Derivative rules" }), {
    target: { value: "reworded:kp_d" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Publish" }));
  fireEvent.click(await screen.findByRole("button", { name: "Check again" }));
  const drafts = await screen.findByRole("group", { name: "Drafts" });
  // The private KB stays reference-only: never silently made public.
  expect(
    within(screen.getByRole("group", { name: "Answers" })).getByRole("radio", {
      name: "Readable through this path only",
    }),
  ).toBeChecked();
  expect(within(drafts).getByRole("radio", { name: "Make the knowledge base public" })).toBeChecked();
  expect(screen.getByRole("combobox", { name: "Derivative rules" })).toHaveValue("reworded:kp_d");
  fireEvent.click(screen.getByRole("button", { name: "Publish" }));
  await waitFor(() => expect(published).toHaveBeenCalled());
  expect(api.publishTemplate.mock.calls[1][1]).toMatchObject({
    kb_choices: { kb_1: "reference_only", kb_2: "make_public" },
    book_choices: {},
    kp_decisions: { kp_l: { kind: "unchanged" }, kp_r: { kind: "reworded", from_id: "kp_d" } },
  });
});
