"use client";

import { navigateTask } from "@/lib/workspace-scope";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAppShell } from "@/context/AppShellContext";
import { Search, X } from "lucide-react";
import { sessionRoute } from "@/lib/mastery-session";
import { searchAllSessions, sessionWorkspaceId } from "@/lib/session-api";
import { useTranslation } from "react-i18next";
import { useChatWorkspaces } from "@/hooks/useChatWorkspaces";
import SessionList from "@/components/SessionList";
import { useSidebarDrawer } from "@/components/layout/AppShell";
import type {
  SessionOrganizationPatch,
  SessionSummary,
} from "@/lib/session-api";
import type { MasteryTopicLabel } from "@/lib/learning-api";
import type { ReadingCollectionLabel } from "@/lib/reading-workspace-api";
import type { StudyCourse } from "@/lib/courses-api";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  mergeManualOrder,
  readSessionOrder,
  writeSessionOrder,
} from "@/lib/sidebar-layout";

// Session data arrives after mount; defer its organization UI with it so
// every workspace route does not download it as part of the initial shell.
const OrganizedSessionList = dynamic(
  () => import("@/components/courses/OrganizedSessionList"),
  {
    ssr: false,
    loading: () => (
      <div aria-busy="true" className="space-y-1.5 px-2 py-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-4 w-3/4 animate-pulse rounded-xs bg-muted/40"
          />
        ))}
      </div>
    ),
  },
);

/** Asks the chat to show what this conversation used (its activity panel) in place of the list. */
export const OPEN_ACTIVITY_EVENT = "dt:open-activity";

interface SidebarShellProps {
  sessions?: SessionSummary[];
  activeSessionId?: string | null;
  /** Conversations the caller is streaming right now; they sort to the top. */
  liveSessionIds?: ReadonlySet<string>;
  loadingSessions?: boolean;
  showSessions?: boolean;
  onNewWorkspaceChat?: (workspaceId: string) => void;
  workspaceRefreshToken?: number;
  onSelectSession?: (sessionId: string) => void | Promise<void>;
  onRenameSession?: (sessionId: string, title: string) => void | Promise<void>;
  onDeleteSession?: (sessionId: string) => void | Promise<void>;
  courses?: StudyCourse[];
  /** Topic labels for grouping mastery study conversations under their path. */
  masteryTopics?: MasteryTopicLabel[];
  /** Collection labels for grouping reading conversations under their shelf. */
  readingCollections?: ReadingCollectionLabel[];
  onOrganizeSession?: (
    sessionId: string,
    patch: SessionOrganizationPatch,
  ) => void | Promise<void>;
}

export function SidebarShell({
  sessions = [],
  activeSessionId = null,
  liveSessionIds,
  loadingSessions = false,
  showSessions = false,
  onNewWorkspaceChat,
  onSelectSession,
  onRenameSession,
  onDeleteSession,
  masteryTopics = [],
  readingCollections = [],
  onOrganizeSession,
}: SidebarShellProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { sidebarCollapsed } = useAppShell();
  const isNarrow = !useMediaQuery("(min-width: 1081px)");
  const drawer = useSidebarDrawer();
  const recentsScrollRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const keyword = query.trim().toLowerCase();
  // One load for the whole column: the workspace groups head their own
  // section with it and the row menus offer it as a move destination.
  const { workspaces } = useChatWorkspaces();

  // The drawer is only up when asked for, whatever the wide-screen preference says.
  const collapsed = sidebarCollapsed && !isNarrow;

  // The order the learner dragged the history region into — conversation ids
  // and group ids in one list, since the two are peers there. Like the
  // collapse preference above it is per-machine view state, hydrated after
  // mount.
  const [sessionOrder, setSessionOrder] = useState<string[]>([]);
  const sessionOrderRef = useRef<string[]>([]);

  useEffect(() => {
    const stored = readSessionOrder();
    sessionOrderRef.current = stored;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessionOrder(stored);
  }, []);

  // A drag only ever speaks for the entries on screen, so it is merged into
  // the stored order rather than replacing it.
  const handleReorderSessions = useCallback((nextIds: string[]) => {
    const merged = mergeManualOrder(sessionOrderRef.current, nextIds);
    sessionOrderRef.current = merged;
    setSessionOrder(merged);
    writeSessionOrder(merged);
  }, []);

  const handleResetSessionOrder = useCallback(() => {
    sessionOrderRef.current = [];
    setSessionOrder([]);
    writeSessionOrder([]);
  }, []);

  // Everything the learner has, minus the archived and minus the tutor threads
  // that render nested under the conversation that spawned them.
  //
  // Keep the complete index here. OrganizedSessionList limits the initial
  // rendering and exposes older conversations through Show more.
  const visibleSessions = sessions.filter(
    (session) =>
      !session.preferences?.archived && !session.preferences?.parent_session_id,
  );

  const sessionSection =
showSessions &&
        onSelectSession &&
        onRenameSession &&
        onDeleteSession ? (
          <section>
            <div className="px-5 py-2.5">
              <label className="dt-filter-search !w-full">
                <Search size={15} aria-hidden="true" />
                <input type="search" maxLength={200} aria-label={t("Search conversations...")}
                  placeholder={t("Search conversations...")} value={query}
                  onChange={event => setQuery(event.target.value)} />
              </label>
            </div>
            {loadingSessions ? (
              <SessionList
                sessions={[]}
                activeSessionId={activeSessionId}
                loading
                onSelect={onSelectSession}
                onRename={onRenameSession}
                onDelete={onDeleteSession}
                compact
              />
            ) : keyword ? (
              <SessionSearchResults key={keyword} keyword={keyword} sessions={sessions} onOpen={href => {
                drawer?.close();
                navigateTask(href, router.push);
              }} />
            ) : onOrganizeSession ? (
              <OrganizedSessionList
                sessions={visibleSessions}
                // Course grouping temporarily hidden pending further product
                // work; passing [] keeps the list flat without touching the
                // course data callers still fetch.
                courses={[]}
                workspaces={workspaces}
                groupWorkspaces
                roomy
                onNewWorkspaceChat={onNewWorkspaceChat}
                masteryTopics={masteryTopics}
                readingCollections={readingCollections}
                activeSessionId={activeSessionId}
                liveSessionIds={liveSessionIds}
                manualOrder={sessionOrder}
                onReorder={handleReorderSessions}
                onResetOrder={handleResetSessionOrder}
                scrollRef={recentsScrollRef}
                onSelect={(sessionId) => {
                  drawer?.close();
                  return onSelectSession(sessionId);
                }}
                onRename={onRenameSession}
                onDelete={onDeleteSession}
                onOrganize={onOrganizeSession}
              />
            ) : (
              <SessionList
                sessions={visibleSessions}
                activeSessionId={activeSessionId}
                onSelect={(sessionId) => {
                  drawer?.close();
                  return onSelectSession(sessionId);
                }}
                onRename={onRenameSession}
                onDelete={onDeleteSession}
                compact
              />
            )}
          </section>
        ) : null;

  /* The rail owns the destinations, so this column only carries conversations.
     AppShell puts it at the page's right on chat routes, and in a drawer there
     on narrower screens. "New chat" and folding it live in the chat's header. */
  if (collapsed) return null;
  return (
    <aside className="flex h-full w-[344px] max-w-[85vw] shrink-0 flex-col border-l border-[var(--border-soft)] bg-[var(--card)]">
      <div className="shrink-0 border-b border-[var(--border-soft)] px-5 pt-4">
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 text-[15px] font-semibold">{t("Past conversations")}</h2>
          {drawer && isNarrow ? (
            <button type="button" onClick={drawer.close} aria-label={t("Close") as string} className="-mr-2 inline-flex size-9 items-center justify-center rounded-sm text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"><X size={16} strokeWidth={1.8} aria-hidden="true" /></button>
          ) : null}
        </div>
        <div className="mt-2 flex gap-4 text-[14px]">
          <span aria-current="true" className="inline-flex items-center gap-1.5 border-b-2 border-[var(--primary)] px-0.5 pb-2 font-medium">
            {t("All")}
            {visibleSessions.length ? <em className="rounded-full bg-[var(--muted)] px-1.5 text-[12px] not-italic leading-5 text-[var(--muted-foreground)]">{visibleSessions.length}</em> : null}
          </span>
          <button type="button" className="border-b-2 border-transparent px-0.5 pb-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            onClick={() => {
              drawer?.close();
              window.dispatchEvent(new Event(OPEN_ACTIVITY_EVENT));
            }}>
            {t("Used in this one")}
          </button>
        </div>
      </div>
      <div ref={recentsScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        {sessionSection}
      </div>
    </aside>
  );
}

function SessionSearchResults({ keyword, sessions, onOpen }: {
  keyword: string;
  sessions: SessionSummary[];
  onOpen: (href: string) => void;
}) {
  const { t } = useTranslation();
  const [matches, setMatches] = useState<SessionSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const rows = await searchAllSessions(keyword, controller.signal, { allWorkspaces: true });
        if (!controller.signal.aborted) setMatches(rows);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [keyword]);

  const key = (session: SessionSummary, id = session.session_id) =>
    JSON.stringify([sessionWorkspaceId(session), id]);
  const remote = new Map((matches ?? []).map(row => [key(row), row]));
  const rows = new Map(sessions.map(row => [key(row), row]));
  for (const [id, row] of remote) rows.set(id, row);
  const results = Array.from(rows.values()).flatMap(row => {
    if (row.preferences?.archived) return [];
    const parentId = row.preferences?.parent_session_id;
    const parent = parentId ? rows.get(key(row, parentId)) : undefined;
    const detail = parentId ? (!parent?.preferences?.archived && parent?.title) || t("Little Tutor") : "";
    const title = row.title || (parentId ? t("Little Tutor") : t("New chat"));
    if (!remote.has(key(row)) && ![title, detail, row.last_message, row.preferences?.tutor_selected_text]
      .some(value => value?.toLowerCase().includes(keyword))) return [];
    return [{ href: sessionRoute(row), title, detail }];
  });
  const status = failed ? t("Could not search chat history. Try again.")
    : !results.length ? (matches ? t("No conversations found") : t("Loading...")) : "";
  return <>
    {status && <p role="status" className="px-2 py-1 text-xs text-muted-foreground">{status}</p>}
    {results.map(({ href, title, detail }) => (
    <Link key={href} href={href} prefetch={false}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onOpen(href);
      }}
      className="block rounded-xs px-2 py-1 hover:bg-background">
      <span className="block truncate text-[13px]">{title}</span>
      {detail && <span className="block truncate text-xs text-muted-foreground">{detail}</span>}
    </Link>
    ))}
  </>;
}
