import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import BookChatPanel from "@/app/(workspace)/learning/books/components/BookChatPanel";
import type { Book, Page } from "@/lib/book-types";

const fixture = vi.hoisted(() => ({
  session: vi.fn(),
  t: (key: string) => key,
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: fixture.t }) }));
vi.mock("@/context/AppShellContext", () => ({ useAppShell: () => ({ language: "en" }) }));
vi.mock("@/lib/session-api", () => ({ getSession: fixture.session }));
vi.mock("@/lib/attachment-limits", () => ({ useAttachmentLimits: () => ({ maxFileBytes: 1000, maxTotalBytes: 1000 }) }));
vi.mock("@/components/common/AssistantResponse", () => ({
  default: ({ content }: { content: string }) => <p>{content}</p>,
}));

it("restores a bound page session after StrictMode cancels the first load", async () => {
  fixture.session.mockImplementation(() => Promise.resolve({
    messages: [{ role: "assistant", content: "Canonical restored answer" }],
  }));
  render(<StrictMode>
    <BookChatPanel book={{ id: "same", language: "en" } as Book}
      requestedRef="book:same" page={{ id: "page" } as Page}
      open initialSessionId="canonical-session" onClose={vi.fn()} />
  </StrictMode>);
  expect(await screen.findByText("Canonical restored answer")).toBeVisible();
  expect(fixture.session).toHaveBeenCalledWith("canonical-session");
});

it("clears the page conversation and does not bring it back on the next visit", async () => {
  localStorage.removeItem("deeptutor.bookChat.cleared");
  fixture.session.mockImplementation(() => Promise.resolve({
    messages: [{ role: "assistant", content: "An earlier answer" }],
  }));
  const props = {
    book: { id: "same", language: "en" } as Book,
    requestedRef: "book:same",
    page: { id: "page", title: "3.1 Linear maps" } as Page,
    open: true,
    initialSessionId: "old-session",
    onClose: vi.fn(),
  };
  const first = render(<BookChatPanel {...props} />);
  expect(await screen.findByText("An earlier answer")).toBeVisible();
  // The page the question is about rides in the composer.
  expect(screen.getByText("3.1 Linear maps")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Clear conversation" }));
  expect(await screen.findByText(/Ask a question about this page/)).toBeVisible();
  first.unmount();

  fixture.session.mockClear();
  render(<BookChatPanel {...props} />);
  expect(screen.getByText(/Ask a question about this page/)).toBeVisible();
  expect(fixture.session).not.toHaveBeenCalled();
});

// Prototype book-read.html: the panel beside a book page is "本页导师".
it("names itself the page tutor", () => {
  render(<BookChatPanel book={{ id: "same", language: "en" } as Book}
    requestedRef="book:same" page={{ id: "page" } as Page} open onClose={vi.fn()} />);
  expect(screen.getByText("Page tutor")).toBeVisible();
  expect(screen.queryByText("Page Chat")).toBeNull();
});
