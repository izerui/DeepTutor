import { learningRows, studyRoute } from "@/components/learning/LearningTable";
import { apiFetch, apiUrl } from "@/lib/api";
import { allLearningActivity, type LearningSources } from "@/lib/learning-dashboard";
import { learningLibrary } from "@/lib/learning-library";
import { READING_MATERIALS, readingCollectionRoute } from "@/lib/learning-routes";
import { sessionRoute } from "@/lib/mastery-session";
import { listNotebooks } from "@/lib/notebook-api";
import { listNotes } from "@/lib/notes-api";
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
const EMPTY: LearningSources = { books: [], mastery: [], reading: [], watching: [] };

async function learning(t: T): Promise<OwnItem[]> {
  const [index, home] = await Promise.all([
    apiFetch(apiUrl(scopedUrl("/api/dashboard/learning-index", ""))).then((response) => {
      if (!response.ok) throw new Error("Learning index unavailable");
      return response.json() as Promise<{ sources: LearningSources }>;
    }),
    getHome().catch(() => null),
  ]);
  const sources = { ...EMPTY, ...index.sources };
  return learningRows(allLearningActivity(sources), sources.mastery, home?.joined ?? [], [], t)
    .map((row) => ({ key: row.key, title: row.title, kind: row.type, href: studyRoute(row) }));
}

async function materials(t: T): Promise<OwnItem[]> {
  const { items } = await learningLibrary<ReadingLibraryMaterial>("materials");
  return items.map((row) => {
    const workspace = row.content_workspace_id ?? "";
    const held = row.collections?.[0]?.workspace_id;
    return {
      key: `material:${workspace}:${row.material_id}`,
      title: row.title,
      kind: t("Reading material"),
      // One that is in no collection yet is opened from its row.
      href: held ? readingCollectionRoute(held, workspace) : scopedUrl(`${READING_MATERIALS}?q=${encodeURIComponent(row.title)}`, workspace),
    };
  });
}

async function writing(t: T): Promise<OwnItem[]> {
  const { documents } = await listNotes();
  return documents.map((page) => ({ key: `page:${page.id}`, title: page.title || t("Untitled"), kind: t("Writing"), href: scopedUrl(`/co-writer/${page.id}`) }));
}

async function notebooks(t: T): Promise<OwnItem[]> {
  return (await listNotebooks()).filter((row) => !row.unreadable).map((row) => ({ key: `notebook:${row.id}`, title: row.name, kind: t("Notebook"), href: scopedUrl(notebookRoute(row.id)) }));
}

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
  let read: Promise<PromiseSettledResult<OwnItem[]>[]> | null = null;
  return async (query, signal) => {
    read ??= Promise.allSettled(lists.map((load) => load(t)));
    const [named, said] = await Promise.all([
      read,
      ai ? searchSessions(query, 4, 0, signal, { allWorkspaces: true }).then(({ sessions }) => sessions, () => null) : [],
    ]);
    const items = named.flatMap((result) => (result.status === "fulfilled" ? result.value : [])).filter((item) => matches(query, item.title));
    // A material and the collection that holds it lead to the same page.
    const once = [...new Map(items.map((item) => [item.href, item])).values()];
    // A name that begins with what was typed is most likely the one meant.
    const starts = (item: OwnItem) => Number(!item.title.toLocaleLowerCase().startsWith(query.toLocaleLowerCase()));
    return {
      items: [
        ...once.sort((a, b) => starts(a) - starts(b)).slice(0, 8),
        ...(said ?? []).map((session) => ({ key: `chat:${session.session_id}`, title: session.title || t("Untitled"), kind: t("Conversation"), href: sessionRoute(session), excerpt: session.match_excerpt || undefined })),
      ],
      partial: said === null || named.some((result) => result.status === "rejected"),
    };
  };
}
