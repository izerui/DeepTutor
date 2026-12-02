"use client";

import {
  SEGMENT_TRACK_CLASS,
  segmentTabClass,
} from '@/components/layout/FeaturePage'
import { navigateTask } from "@/lib/workspace-scope";
import { sessionWorkspaceId } from "@/lib/session-api";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Loader2,
  RefreshCw,
  Search,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import OrganizedSessionList from "@/components/courses/OrganizedSessionList";
import ArchivedConversations from "@/components/space/ArchivedConversations";
import ChatHistoryTable from "@/components/space/ChatHistoryTable";
import { listCourses, type StudyCourse } from "@/lib/courses-api";
import SpaceSectionHeader from "@/components/space/SpaceSectionHeader";
import { useAppShell } from "@/context/AppShellContext";
import {
  fetchMasteryTopicIndex,
  type MasteryTopicLabel,
} from "@/lib/learning-api";
import { sessionRoute } from "@/lib/mastery-session";
import {
  fetchReadingCollectionIndex,
  type ReadingCollectionLabel,
} from "@/lib/reading-workspace-api";
import { collectArchivedConversations } from "@/lib/session-archive";
import { notifySessionsChanged } from "@/lib/session-events";
import {
  deleteSession,
  listAllSessions,
  searchAllSessions,
  updateSessionTitle,
  updateSessionOrganization,
  type SessionOrganizationPatch,
  type SessionSearchResult,
  type SessionSummary,
} from "@/lib/session-api";

/**
 * The learning space's conversation history: search, filter, and the archive.
 *
 * A conversation reopens on the surface it was held in (see ``sessionRoute``),
 * not always in the main chat. This page used to send everything to `/chat`,
 * which for a reading conversation meant reopening it with its material closed
 * and its citations pointing at a document that is not on screen.
 */
export interface ChatHistorySectionProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
}

export default function ChatHistorySection({
  icon,
  title,
  description,
}: ChatHistorySectionProps = {}) {
  const basePath = "/chat";
  const { t } = useTranslation();
  const router = useRouter();
  const { activeSessionId, setActiveSessionId } = useAppShell();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [masteryTopics, setMasteryTopics] = useState<MasteryTopicLabel[]>([]);
  const [readingCollections, setReadingCollections] = useState<
    ReadingCollectionLabel[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SessionSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchVersion, setSearchVersion] = useState(0);
  const searchGenerationRef = useRef(0);
  const [courses, setCourses] = useState<StudyCourse[]>([]);
  const [courseFilter, setCourseFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [archiveFilter, setArchiveFilter] = useState("active");
  // "table" is the 2026-12 prototype; "grouped" keeps the organised list with
  // its rename / pin / move-to-subject menu.
  const [view, setView] = useState<"table" | "grouped">("table");
  const [archivingId, setArchivingId] = useState<string | null>(null);

  // ``quiet`` refetches without swapping the panel for its skeleton: a restore
  // acts on one row and says so on that row, so blanking the whole archive
  // underneath it would be the only thing the eye followed.
  const load = useCallback(async (force = false, quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      // Topic and collection labels only name which surface an archived
      // conversation came from, so losing them costs that line, never the
      // conversation.
      const [nextSessions, nextTopics, nextCollections, nextCourses] = await Promise.all([
        listAllSessions({ force, allWorkspaces: true }),
        fetchMasteryTopicIndex().catch(() => [] as MasteryTopicLabel[]),
        fetchReadingCollectionIndex().catch(
          () => [] as ReadingCollectionLabel[],
        ),
        // Subjects only label and filter rows; the list stands without them.
        listCourses({ force }).catch(() => [] as StudyCourse[]),
      ]);
      setSessions(nextSessions);
      setCourses(nextCourses);
      setMasteryTopics(nextTopics);
      setReadingCollections(nextCollections);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  const reload = useCallback(
    async (force = false, quiet = false) => {
      await load(force, quiet);
      setSearchVersion((version) => version + 1);
    },
    [load],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    const generation = ++searchGenerationRef.current;
    const term = query.trim();
    setSearchError(false);
    if (!term) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchResults([]);
    setSearchLoading(true);
    let controller: AbortController | null = null;
    const timer = window.setTimeout(() => {
      controller = new AbortController();
      searchAllSessions(term, controller.signal, { allWorkspaces: true })
        .then((results) => {
          if (generation !== searchGenerationRef.current) return;
          setSearchResults(results);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          if (generation !== searchGenerationRef.current) return;
          setSearchResults([]);
          setSearchError(true);
        })
        .finally(() => {
          if (generation === searchGenerationRef.current)
            setSearchLoading(false);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [query, searchVersion]);

  // Subjects offered as filters: every active one, plus an archived subject
  // that still has conversations here.
  const subjectOptions = useMemo(
    () =>
      courses.filter(
        (course) =>
          course.status !== "archived" ||
          sessions.some((s) => s.preferences?.course_id === course.id),
      ),
    [courses, sessions],
  );
  const archivedCount = useMemo(
    () => sessions.filter((s) => s.preferences?.archived).length,
    [sessions],
  );

  const filteredSessions = useMemo(() => {
    const source = query.trim() ? searchResults : sessions;
    return source.filter((session) => {
      const prefs = session.preferences ?? {};
      if (archiveFilter === "active" && prefs.archived) return false;
      if (archiveFilter === "archived" && !prefs.archived) return false;
      if (courseFilter === "unclassified" && prefs.course_id) return false;
      if (
        courseFilter !== "all" &&
        courseFilter !== "unclassified" &&
        prefs.course_id !== courseFilter
      )
        return false;
      if (
        kindFilter === "chat" &&
        (prefs.session_kind === "selection_tutor" ||
          prefs.session_kind === "quiz_followup")
      )
        return false;
      if (
        kindFilter === "selection_tutor" &&
        prefs.session_kind !== "selection_tutor"
      )
        return false;
      return true;
    });
  }, [archiveFilter, courseFilter, kindFilter, query, searchResults, sessions]);

  const handleSelect = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId);
      const session = filteredSessions.find(
        (item) => item.session_id === sessionId,
      );
      navigateTask(session ? sessionRoute(session) : `${basePath}/${sessionId}`, router.push);
    },
    [basePath, filteredSessions, router, setActiveSessionId],
  );

  const handleRename = useCallback(
    async (sessionId: string, title: string) => {
      await updateSessionTitle(
        sessionId,
        title,
        sessionWorkspaceId(
          filteredSessions.find((item) => item.session_id === sessionId),
        ),
      );
      await reload(true);
    },
    [filteredSessions, reload],
  );

  const handleDelete = useCallback(
    async (sessionId: string) => {
      if (!window.confirm(t("Permanently delete this chat, its tutor threads, and the files generated in them? This cannot be undone."))) return;
      await deleteSession(
        sessionId,
        sessionWorkspaceId(
          filteredSessions.find((item) => item.session_id === sessionId),
        ),
      );
      if (activeSessionId === sessionId) setActiveSessionId(null);
      setSessions((prev) =>
        prev.filter((session) => session.session_id !== sessionId),
      );
      setSearchResults((prev) =>
        prev.filter((session) => session.session_id !== sessionId),
      );
      setSearchVersion((version) => version + 1);
    },
    [activeSessionId, filteredSessions, setActiveSessionId, t],
  );

  // The archived view is built from the same filtered set as the list, so the
  // search box and the type filter still narrow it.
  const archiveBuckets = useMemo(
    () =>
      collectArchivedConversations({
        sessions: filteredSessions,
        masteryTopics,
        readingCollections,
      }),
    [filteredSessions, masteryTopics, readingCollections],
  );

  const handleRestore = useCallback(
    async (sessionId: string) => {
      setRestoringId(sessionId);
      try {
        await updateSessionOrganization(
          sessionId,
          { archived: false },
          sessionWorkspaceId(
            filteredSessions.find((item) => item.session_id === sessionId),
          ),
        );
        // Restoring cascades to the tutor threads under the conversation, so
        // the server's own list is what says which rows are left.
        await reload(true, true);
        notifySessionsChanged();
      } finally {
        setRestoringId(null);
      }
    },
    [filteredSessions, reload],
  );

  const handleOrganize = useCallback(
    async (sessionId: string, patch: SessionOrganizationPatch) => {
      await updateSessionOrganization(
        sessionId,
        patch,
        sessionWorkspaceId(
          filteredSessions.find((item) => item.session_id === sessionId),
        ),
      );
      await reload(true);
      // Archiving or restoring here changes what the sidebar beside this page
      // is allowed to show, and that list was fetched when the shell mounted.
      notifySessionsChanged();
    },
    [filteredSessions, reload],
  );

  const handleArchive = useCallback(
    async (sessionId: string) => {
      setArchivingId(sessionId);
      try {
        await handleOrganize(sessionId, { archived: true });
      } finally {
        setArchivingId(null);
      }
    },
    [handleOrganize],
  );

  const tableShown =
    view === "table" &&
    !loading &&
    !searchLoading &&
    !searchError &&
    filteredSessions.length > 0;

  const HeaderIcon = icon ?? History;
  const headerTitle = title ?? t("Chat History");
  const headerDescription =
    description ??
    t(
      "Browse, rename, delete, and reopen previous conversations from your learning space.",
    );

  return (
    <div className="space-y-6">
      <SpaceSectionHeader
        title={headerTitle}
        description={headerDescription}
        meta={
          <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
            {sessions.length} {t("conversations")}
          </span>
        }
        action={
          <button
            type="button"
            onClick={() => void reload(true)}
            disabled={loading || searchLoading}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[color-mix(in_srgb,var(--border)_50%,transparent)] px-3 py-1.5 text-[12px] font-medium text-[var(--muted-foreground)] transition-colors hover:border-[var(--border)] hover:text-[var(--foreground)] disabled:opacity-40"
          >
            {loading || searchLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {t("Refresh")}
          </button>
        }
      />

      <section>
        <div className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-[14px] text-[var(--muted-foreground)] focus-within:border-[var(--ring)] sm:max-w-[300px]">
              <Search size={15} strokeWidth={1.7} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={200}
                placeholder={t("Search chat history...")}
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--foreground)] outline-none placeholder:text-[color-mix(in_srgb,var(--muted-foreground)_55%,transparent)]"
              />
            </label>
            <label className="sr-only" htmlFor="history-kind-filter">
              {t("Filter by conversation type")}
            </label>
            <select
              id="history-kind-filter"
              value={kindFilter}
              onChange={(event) => setKindFilter(event.target.value)}
              className="h-9 rounded-full border border-[var(--border)] bg-[var(--background)] px-3 text-[13px] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            >
              <option value="all">{t("All conversation types")}</option>
              <option value="chat">{t("Main conversations")}</option>
              <option value="selection_tutor">{t("Tutor threads")}</option>
            </select>
            <div
              role="tablist"
              aria-label={t("Filter by archive status")}
              className={`${SEGMENT_TRACK_CLASS} sm:ml-auto`}
            >
              {(
                [
                  ["active", t("Ongoing")],
                  ["archived", `${t("Archived")} ${archivedCount}`],
                  ["all", t("All")],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={archiveFilter === value}
                  onClick={() => setArchiveFilter(value)}
                  className={segmentTabClass(archiveFilter === value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {subjectOptions.length > 0 ? (
              <div
                role="tablist"
                aria-label={t("Filter by subject")}
                className={SEGMENT_TRACK_CLASS}
              >
                {[
                  { id: "all", name: t("All") },
                  ...subjectOptions.map((c) => ({ id: c.id, name: c.name })),
                  { id: "unclassified", name: t("Unclassified") },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={courseFilter === option.id}
                    onClick={() => setCourseFilter(option.id)}
                    className={segmentTabClass(courseFilter === option.id)}
                  >
                    {option.name}
                  </button>
                ))}
              </div>
            ) : null}
            <div
              role="tablist"
              aria-label={t("History layout")}
              className={`${SEGMENT_TRACK_CLASS} ml-auto`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "table"}
                onClick={() => setView("table")}
                className={segmentTabClass(view === "table")}
              >
                {t("Table")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "grouped"}
                onClick={() => setView("grouped")}
                className={segmentTabClass(view === "grouped")}
              >
                {t("Grouped")}
              </button>
            </div>
          </div>
        </div>

        <div
          className={
            tableShown
              ? ""
              : "rounded-2xl border border-[var(--border)] bg-[var(--card)] px-3 py-3"
          }
        >
          {loading || searchLoading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-8 animate-pulse rounded-xs bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]"
                />
              ))}
            </div>
          ) : searchError ? (
            <div role="alert" className="flex items-center justify-between gap-3 px-2 py-4 text-[12.5px] text-[var(--muted-foreground)]">
              <p>{t("Could not search chat history. Try again.")}</p>
              <button
                type="button"
                onClick={() => setSearchVersion((version) => version + 1)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[var(--border)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              >
                <RefreshCw size={13} strokeWidth={1.8} />
                {t("Retry")}
              </button>
            </div>
          ) : view === "table" ? (
            filteredSessions.length === 0 ? (
              <p className="px-2 py-10 text-center text-[14px] text-[var(--muted-foreground)]">
                {archiveFilter === "archived" && !query.trim()
                  ? t("Nothing is archived yet.")
                  : t("No conversations match these filters.")}
              </p>
            ) : (
              <ChatHistoryTable
                sessions={filteredSessions}
                courses={courses}
                busyId={restoringId ?? archivingId}
                onOpen={handleSelect}
                onArchive={(id) => void handleArchive(id)}
                onRestore={(id) => void handleRestore(id)}
                onDelete={(id) => void handleDelete(id)}
              />
            )
          ) : archiveFilter === "archived" ? (
            <ArchivedConversations
              buckets={archiveBuckets}
              restoringId={restoringId}
              onOpen={handleSelect}
              onRestore={handleRestore}
            />
          ) : (
            <OrganizedSessionList
              sessions={filteredSessions}
              courses={[]}
              activeSessionId={activeSessionId}
              onSelect={handleSelect}
              onRename={handleRename}
              onDelete={handleDelete}
              onOrganize={handleOrganize}
            />
          )}
        </div>
      </section>
    </div>
  );
}
