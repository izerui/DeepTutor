import { learningRows, studyRoute } from "@/components/learning/LearningTable";
import { apiFetch, apiUrl } from "@/lib/api";
import { allLearningActivity, type LearningSources } from "@/lib/learning-dashboard";
import { learningLibrary } from "@/lib/learning-library";
import { READING_MATERIALS, readingCollectionRoute } from "@/lib/learning-routes";
import { sessionRoute } from "@/lib/mastery-session";
import type { NotebookSummary } from "@/lib/notebook-api";
import type { NoteSummary } from "@/lib/notes-api";
import type { ReadingLibraryMaterial } from "@/lib/reading-workspace-api";
import { notebookRoute } from "@/lib/resource-routes";
import { searchSessions } from "@/lib/session-api";
import { getHome } from "@/lib/tasks-api";
import { scopedUrl } from "@/lib/workspace-scope";
import { matches } from "@/shared/ui/FilterBar";

/** Something of the learner's own that a search can lead to. */
export interface OwnItem {
  key: string;
  title: string;
  /** What it is: "Path", "Material". */
  kind: string;
  href: string;
  /** Where in it the words were found. */
  excerpt?: string;
}

type T = (key: string) => string;
/** What one source holds, and whether all of it could be read. */
interface Read {
  items: OwnItem[];
  partial?: boolean;
}
interface Kept {
  content_workspace_id?: string;
}
const EMPTY: LearningSources = { books: [], mastery: [], reading: [], watching: [] };

async function json<R>(path: string): Promise<R> {
  // Account-wide: every row says which workspace keeps it.
  const response = await apiFetch(apiUrl(scopedUrl(path, "")), { cache: "no-store" });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json() as Promise<R>;
}

async function learning(t: T): Promise<Read> {
  const [index, home] = await Promise.all([
    json<{ sources: LearningSources; failed?: string[] }>("/api/dashboard/learning-index"),
    getHome().catch(() => null),
  ]);
  const sources = { ...EMPTY, ...index.sources };
  return {
    items: learningRows(allLearningActivity(sources), sources.mastery, home?.joined ?? [], [], t)
      .map((row) => ({ key: row.key, title: row.title, kind: row.type, href: studyRoute(row) })),
    partial: !home || Boolean(index.failed?.length),
  };
}

async function materials(t: T): Promise<Read> {
  const { items, unavailable_workspaces } = await learningLibrary<ReadingLibraryMaterial>("materials");
  return {
    items: items.map((row) => {
      const workspace = row.content_workspace_id ?? "";
      const held = row.collections?.[0]?.workspace_id;
      const route = held ? new URL(readingCollectionRoute(held, workspace), "http://here") : null;
      route?.searchParams.set("material", row.material_id);
      return {
        key: `material:${workspace}:${row.material_id}`,
        title: row.title,
        kind: t("Reading material"),
        // One that is in no collection yet is opened from its row.
        href: route ? `${route.pathname}${route.search}` : scopedUrl(`${READING_MATERIALS}?q=${encodeURIComponent(row.title)}`, workspace),
      };
    }),
    partial: Boolean(unavailable_workspaces?.length),
  };
}

const shelf = <Row extends Kept>(kind: string, item: (row: Row, workspace: string) => OwnItem | null) => async (): Promise<Read> => {
  const { items, unavailable_workspaces } = await json<{ items: Row[]; unavailable_workspaces?: string[] }>(`/api/dashboard/source-library/${kind}`);
  return { items: items.flatMap((row) => item(row, row.content_workspace_id ?? "") ?? []), partial: Boolean(unavailable_workspaces?.length) };
};

const writing = (t: T) => shelf<NoteSummary & Kept>("drafts", (page, workspace) => ({
  key: `page:${workspace}:${page.id}`, title: page.title || t("Untitled"), kind: t("Writing"), href: scopedUrl(`/co-writer/${page.id}`, workspace),
}))();

const notebooks = (t: T) => shelf<NotebookSummary & Kept>("notebooks", (row, workspace) => (row.unreadable ? null : {
  key: `notebook:${workspace}:${row.id}`, title: row.name, kind: t("Notebook"), href: scopedUrl(notebookRoute(row.id), workspace),
}))();

export interface OwnFound {
  items: OwnItem[];
  /** Some of it could not be looked through. */
  partial: boolean;
}

/**
 * Looks through what the learner has, by name, and through their conversations
 * by what was said. The lists are read once per search box: typing on narrows
 * them here. `ai` is whether the parts that need it are open to this account.
 */
export function ownContent(t: T, ai: boolean): (query: string, signal: AbortSignal) => Promise<OwnFound> {
  const lists = [learning, ...(ai ? [materials] : []), writing, notebooks];
  let read: Promise<PromiseSettledResult<Read>[]> | null = null;
  return async (query, signal) => {
    read ??= Promise.allSettled(lists.map((load) => load(t)));
    const [named, said] = await Promise.all([
      read,
      ai ? searchSessions(query, 4, 0, signal, { allWorkspaces: true }).catch(() => null) : { sessions: [], unavailable_workspaces: [] },
    ]);
    const items = named.flatMap((result) => (result.status === "fulfilled" ? result.value.items : [])).filter((item) => matches(query, item.title));
    // A name that begins with what was typed is most likely the one meant.
    const starts = (item: OwnItem) => Number(!item.title.toLocaleLowerCase().startsWith(query.toLocaleLowerCase()));
    return {
      items: [
        ...items.sort((a, b) => starts(a) - starts(b)).slice(0, 8),
        ...(said?.sessions ?? []).map((session) => ({ key: `chat:${session.content_workspace_id ?? ""}:${session.session_id}`, title: session.title || t("Untitled"), kind: t("Conversation"), href: sessionRoute(session), excerpt: session.match_excerpt || undefined })),
      ],
      partial: !said || Boolean(said.unavailable_workspaces?.length) || named.some((result) => result.status === "rejected" || result.value.partial),
    };
  };
}
