"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, ChevronRight, PenLine, Plus, Store } from "lucide-react";
import { useTranslation } from "react-i18next";

import { itemHref, kindLabel, openHref, STATUS_TONE, statusLabel } from "@/components/catalog/catalog-format";
import { ListingPanel } from "@/components/catalog/ListingPanel";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { LessonEditor } from "@/components/tasks/LessonEditor";
import { KIND_LABEL } from "@/components/tasks/task-format";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { listMyListings, type CatalogEntry, type CatalogKind } from "@/lib/catalog-api";
import { masteryTopicRoute } from "@/lib/learning-routes";
import { listMySets } from "@/lib/practice-sets-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { serverMessage } from "@/lib/server-message";
import { createCourse, listMyCourses, listMyTasks, type MyTask } from "@/lib/tasks-api";
import { listAuthorTemplates } from "@/lib/teaching-api";
import { navigateTask } from "@/lib/workspace-scope";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import CourseWorkshop from "./CourseWorkshop";

/** One thing one made: how it stands with its learners and with the market. */
interface MadeRow {
  key: string;
  kind: CatalogKind | "lesson";
  id: string;
  title: string;
  /** Before the market is asked: still a draft, out to its learners, or withdrawn. */
  published: "draft" | "published" | "archived";
  listing?: CatalogEntry;
  /** A lesson no course holds (made before courses, or taken out of one). */
  lesson?: MyTask;
  note?: string;
  updatedAt: number;
  editHref?: string;
}

const PUBLISHED: Record<MadeRow["published"], { label: string; tone: string }> = {
  draft: { label: "Draft", tone: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
  published: { label: "Published", tone: "bg-[var(--muted)] text-[var(--ink-secondary)]" },
  archived: { label: "Withdrawn", tone: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
};

const errorText = (error: unknown, t: (key: string, values?: Record<string, unknown>) => string) =>
  error instanceof Error ? serverMessage(error.message, t) : String(error);

/**
 * "What I made" (docs/design/prototype/mine.html): courses, paths, practice
 * sets and whatever else one listed, in one table — where each stands and how
 * many learn it — with its market listing beside it. `?edit=` opens a course
 * in its workshop.
 */
export default function MadeHub() {
  const params = useSearchParams();
  const router = useRouter();
  const edit = params.get("edit");
  const task = params.get("task");
  if (edit) {
    return (
      <CourseWorkshop
        key={edit}
        courseId={edit}
        lessonId={task}
        onLeave={() => router.replace("/mine")}
      />
    );
  }
  return <MadeTable lessonId={task} create={params.get("create") === "1"} />;
}

function MadeTable({ lessonId, create }: { lessonId: string | null; create: boolean }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { isAdmin } = useAuthStatus();
  const [rows, setRows] = useState<MadeRow[] | null>(null);
  const [error, setError] = useState("");
  const [reads, setReads] = useState(0);
  const [creating, setCreating] = useState(create);
  const reload = useCallback(() => setReads((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    // Four features each know their own part; one that fails is named, the rest still show.
    Promise.allSettled([listMyCourses(), listMySets(), listAuthorTemplates(), listMyListings(), listMyTasks()]).then(([courses, sets, paths, listings, tasks]) => {
      if (!alive) return;
      const failed = [courses, sets, paths, listings, tasks].find((result) => result.status === "rejected");
      setError(failed ? errorText(failed.reason, t) : "");
      const listed = new Map((listings.status === "fulfilled" ? listings.value : []).map((entry) => [`${entry.kind}:${entry.id}`, entry]));
      const take = (key: string) => {
        const entry = listed.get(key);
        listed.delete(key);
        return entry;
      };
      const next: MadeRow[] = [
        ...(courses.status === "fulfilled" ? courses.value : []).map((course) => ({
          key: `course:${course.id}`, kind: "course" as const, id: course.id, title: course.title, published: course.status,
          listing: take(`course:${course.id}`), note: t("{{count}} lessons", { count: course.task_count }) as string, updatedAt: course.updated_at,
          editHref: `/mine?edit=${encodeURIComponent(course.id)}`,
        })),
        ...(paths.status === "fulfilled" ? paths.value : []).filter((path) => path.is_owner && path.status !== "archived").map((path) => ({
          key: `mastery_path:${path.id}`, kind: "mastery_path" as const, id: path.id, title: path.title,
          published: path.current_revision > 0 ? "published" as const : "draft" as const,
          listing: take(`mastery_path:${path.id}`), updatedAt: path.updated_at,
          editHref: path.draft_path_id ? masteryTopicRoute(path.draft_path_id, path.draft_workspace_id) : undefined,
        })),
        ...(sets.status === "fulfilled" ? sets.value : []).map((set) => ({
          key: `practice_set:${set.id}`, kind: "practice_set" as const, id: set.id, title: set.title, published: set.status,
          listing: take(`practice_set:${set.id}`), updatedAt: set.updated_at, editHref: `/practice-sets?set=${encodeURIComponent(set.id)}`,
        })),
      ];
      // Books and knowledge bases appear here once they were offered to others.
      for (const entry of listed.values()) {
        next.push({
          key: `${entry.kind}:${entry.id}`, kind: entry.kind, id: entry.id, title: entry.title, published: "published", listing: entry,
          updatedAt: entry.updated_at ?? entry.listed_at ?? 0, editHref: openHref({ kind: entry.kind, id: entry.id, name: entry.title }),
        });
      }
      for (const lesson of tasks.status === "fulfilled" ? tasks.value.filter((item) => !item.course_id) : []) {
        next.push({ key: `lesson:${lesson.id}`, kind: "lesson", id: lesson.id, title: lesson.title, published: lesson.status, lesson, note: t(KIND_LABEL[lesson.kind]) as string, updatedAt: lesson.updated_at });
      }
      setRows(next.sort((a, b) => b.updatedAt - a.updatedAt));
    });
    return () => {
      alive = false;
    };
  }, [reads, t]);

  // ``?task=``: one's own lesson. In a course it opens there; not one's own, it is looked for among what one joined.
  useEffect(() => {
    if (!lessonId || !rows) return;
    if (rows.some((row) => row.lesson?.id === lessonId)) return;
    let alive = true;
    listMyTasks().catch(() => [] as MyTask[]).then((tasks) => {
      if (!alive) return;
      const own = tasks.find((item) => item.id === lessonId);
      router.replace(own?.course_id
        ? `/mine?edit=${encodeURIComponent(own.course_id)}&task=${encodeURIComponent(own.id)}`
        : `/tasks?tab=joined&task=${encodeURIComponent(lessonId)}`);
    });
    return () => {
      alive = false;
    };
  }, [lessonId, router, rows]);

  const kindName = useCallback((row: MadeRow) => (row.kind === "lesson" ? t("Lesson in no course") : kindLabel(row.kind, t)), [t]);
  const status = useCallback((row: MadeRow) => {
    const entry = row.listing;
    // The market's word counts once there is one; before that, how far the content itself is.
    return entry && entry.status !== "none" && (entry.status !== "draft" || row.published === "published")
      ? { label: statusLabel(entry.status, t), tone: STATUS_TONE[entry.status] ?? "" }
      : { label: t(PUBLISHED[row.published].label) as string, tone: PUBLISHED[row.published].tone };
  }, [t]);

  const columns = useMemo<Column<MadeRow>[]>(() => [
    { key: "name", header: t("Name"), sort: (row) => row.title, cell: (row) => <NameCell title={row.title || t("Untitled")} detail={[kindName(row), row.note].filter(Boolean).join(" · ")} /> },
    {
      key: "state", header: t("Status"), phone: "end", sort: (row) => status(row).label,
      cell: (row) => {
        const { label, tone } = status(row);
        return (
          <span className="flex flex-wrap gap-1">
            <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${tone}`}>{label}</span>
            {row.listing?.needs_classification ? <span className="whitespace-nowrap rounded-full bg-warning-surface px-2 py-0.5 text-[12px] font-medium text-warning-foreground">{t("Needs classification")}</span> : null}
          </span>
        );
      },
    },
    { key: "learners", header: t("Learners"), align: "right", hideBelow: "lg", sort: (row) => row.listing?.learners ?? null, cell: (row) => (row.listing?.learners ?? "—") },
    { key: "recent", header: t("New in 7 days"), align: "right", hideBelow: "xl", sort: (row) => row.listing?.recent_learners ?? null, cell: (row) => (row.listing?.recent_learners ? `+${row.listing.recent_learners}` : "—") },
    {
      key: "updated", header: t("Updated"), align: "right", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", phone: "second",
      sort: (row) => row.updatedAt, cell: (row) => (row.updatedAt ? formatRelativeTime(row.updatedAt, i18n.language) : "—"),
    },
  ], [i18n.language, kindName, status, t]);

  const filters = useMemo<ListFilter<MadeRow>[]>(() => {
    const kinds = new Map((rows ?? []).map((row) => [row.kind as string, kindName(row)]));
    const states = new Set((rows ?? []).map((row) => status(row).label));
    return [
      { key: "kind", label: t("Kind"), any: t("All kinds"), options: kinds.size > 1 ? [...kinds].map(([value, label]) => ({ value, label })) : [], test: (row, value) => row.kind === value },
      { key: "state", label: t("Status"), any: t("Any status"), options: states.size > 1 ? [...states].map((label) => ({ value: label, label })) : [], test: (row, value) => status(row).label === value },
    ];
  }, [kindName, rows, status, t]);

  const listedCount = rows?.filter((row) => row.listing?.status === "listed").length ?? 0;
  const learners = rows?.reduce((sum, row) => sum + (row.listing?.learners ?? 0), 0) ?? 0;
  const start = (
    <button type="button" className={pageActionClass("primary")} onClick={() => setCreating(true)}>
      <Plus size={16} aria-hidden="true" />
      {t("Create a course")}
    </button>
  );
  return (
    <>
      <ListPage
        title={t("What I made")}
        meta={rows?.length ? (
          <span className="flex flex-wrap gap-x-4 text-[13px] text-[var(--muted-foreground)]">
            {([[t("In the market"), listedCount], [t("Learners"), learners]] as const).map(([label, value]) => (
              <span key={String(label)}>{label} <b className="font-semibold text-[var(--foreground)]">{value}</b></span>
            ))}
          </span>
        ) : null}
        action={start}
        error={error}
        onRetry={reload}
        loading={rows === null}
        label={t("What I made")}
        storageKey="made"
        rowTestId="made-row"
        rows={rows ?? []}
        rowKey={(row) => row.key}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search what you made"), text: (row) => [row.title, row.listing?.summary, ...(row.listing?.tags ?? [])] }}
        initialKey={lessonId ? `lesson:${lessonId}` : null}
        note={t("Anyone can make content; an administrator looks at it before it goes into the market.")}
        onOpen={(row) => row.editHref && navigateTask(row.editHref, router.push)}
        detail={(row) => row.lesson
          ? <div className="p-5"><LessonEditor taskId={row.id} onChanged={reload} onDeleted={reload} /></div>
          : <MadeDetail row={row} kind={kindName(row)} status={status(row)} isAdmin={isAdmin} onChanged={reload} />}
        empty={{
          icon: <PenLine size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("You have not made anything yet"),
          description: t("Turn a practice set, a learning path or a book of yours into a course, and others can learn it from the market."),
          action: start,
        }}
      />
      <NewCourseDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

const REPORTED = new Set<string>(["course", "mastery_path"]);

function MadeDetail({ row, kind, status, isAdmin, onChanged }: { row: MadeRow; kind: string; status: { label: string; tone: string }; isAdmin: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const entry = row.listing;
  const links = [
    row.editHref && { href: row.editHref, icon: PenLine, label: t("Edit it"), detail: row.note },
    REPORTED.has(row.kind) && row.published === "published" && { href: `/reports?kind=${row.kind}&id=${encodeURIComponent(row.id)}`, icon: BarChart3, label: t("Learning report"), detail: t("Progress, answers and who joined") },
    entry?.status === "listed" && { href: itemHref(row.kind, row.id), icon: Store, label: t("See it in the market"), detail: t("What learners see") },
  ].filter(Boolean) as { href: string; icon: typeof Store; label: string; detail?: string }[];
  return (
    <div data-testid="made-detail">
      <DetailHead title={row.title || t("Untitled")} meta={kind}>
        {row.editHref ? <Link href={row.editHref} className={pageActionClass("primary")}>{t("Edit")}</Link> : null}
        <span className={`self-center rounded-full px-2 py-0.5 text-[12px] font-medium ${status.tone}`}>{status.label}</span>
      </DetailHead>
      {entry && (entry.learners > 0 || entry.status === "listed") ? (
        <DetailSection title={t("Who joined")} note={t("Last {{count}} days", { count: entry.joins_by_day?.length ?? 14 })}>
          <p className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{entry.learners}<small className="ml-1.5 text-[13px] font-normal text-[var(--muted-foreground)]">{t("learning it")}</small></p>
          {entry.joins_by_day ? <JoinBars days={entry.joins_by_day} /> : null}
        </DetailSection>
      ) : null}
      {links.length ? (
        <DetailSection title={t("What you can do")}>
          <ul className="-my-1 divide-y divide-[var(--border-soft)]">
            {links.map(({ href, icon: Icon, label, detail }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3 py-2.5">
                  <Icon size={15} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-[var(--muted-foreground)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium group-hover:text-[var(--primary)]">{label}</span>
                    {detail ? <span className="block text-[12px] text-[var(--muted-foreground)]">{detail}</span> : null}
                  </span>
                  <ChevronRight size={14} aria-hidden="true" className="text-[var(--muted-foreground)]" />
                </Link>
              </li>
            ))}
          </ul>
        </DetailSection>
      ) : null}
      {row.published === "published" ? (
        <>
          <ListingSteps status={entry?.status ?? "none"} isAdmin={isAdmin} />
          <div className="dt-plain-panel px-5 py-4"><ListingPanel kind={row.kind as CatalogKind} itemId={row.id} onChanged={onChanged} /></div>
        </>
      ) : row.published === "draft" ? (
        <DetailSection title={t("Going into the market")}>
          <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">{t("It is still a draft. Publish it first; then it can be listed.")}</p>
        </DetailSection>
      ) : null}
    </div>
  );
}

/** Who came in, a column a day; today is the darker one. */
function JoinBars({ days }: { days: readonly number[] }) {
  const { t } = useTranslation();
  const peak = Math.max(1, ...days);
  const total = days.reduce((sum, value) => sum + value, 0);
  return (
    <figure className="mt-3">
      <div role="img" aria-label={t("{{count}} joined in the last {{days}} days", { count: total, days: days.length }) as string} className="flex h-12 items-end gap-1">
        {days.map((value, index) => (
          <span key={index} className={`min-h-[2px] flex-1 rounded-t-xxs ${index === days.length - 1 ? "bg-[var(--brand)]" : "bg-[var(--chart-bar)]"}`} style={{ height: `${(value / peak) * 100}%` }} />
        ))}
      </div>
      <figcaption className="mt-1.5 flex justify-between text-[12px] text-[var(--muted-foreground)]">
        <span>{t("{{count}} days ago", { count: days.length - 1 })}</span>
        <span>{t("Today")}</span>
      </figcaption>
    </figure>
  );
}

const STEP_AT: Record<string, number> = { none: 0, draft: 0, rejected: 0, unlisted: 0, taken_down: 0, pending: 1, listed: 3 };

function ListingSteps({ status, isAdmin }: { status: string; isAdmin: boolean }) {
  const { t } = useTranslation();
  const at = STEP_AT[status] ?? 0;
  const steps = [
    { label: t("Fill in how the market shows it"), detail: "" },
    ...(isAdmin ? [] : [{ label: t("Submit for review"), detail: t("An administrator looks at it, usually within a day") }]),
    { label: t("In the market"), detail: t("Changes are reviewed again before learners get them") },
  ];
  const done = isAdmin && at === 3 ? 2 : at;
  return (
    <DetailSection title={t("Going into the market")}>
      <ol className="space-y-2.5">
        {steps.map((step, index) => (
          <li key={step.label} aria-current={index === done ? "step" : undefined} className="flex items-start gap-2.5 text-[13px]">
            <span aria-hidden="true" className="dt-map-point mt-[3px]" data-state={index < done ? "ok" : index === done ? "cur" : "todo"} />
            <span className="min-w-0">
              <span className={index <= done ? "font-medium" : "text-[var(--muted-foreground)]"}>{step.label}</span>
              {step.detail ? <span className="block text-[12px] text-[var(--muted-foreground)]">{step.detail}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </DetailSection>
  );
}

function NewCourseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const create = () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError("");
    createCourse(title.trim())
      .then((course) => router.push(`/mine?edit=${encodeURIComponent(course.id)}`))
      .catch((reason) => {
        setError(errorText(reason, t));
        setBusy(false);
      });
  };
  return (
    <Dialog open={open} onClose={onClose} size="sm" busy={busy} title={t("Create a course") as string} description={t("A course puts practice sets, paths, books and notes in an order.") as string} closeLabel={t("Close") as string}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t("Cancel")}</Button>
          <Button variant="primary" disabled={!title.trim() || busy} onClick={create}>{t("Create and add lessons")}</Button>
        </>
      }>
      <label className="block text-[13px] font-medium">
        {t("New course title")}
        <input data-autofocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) create(); }}
          className="mt-1.5 h-9 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px]" />
      </label>
      {error ? <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p> : null}
    </Dialog>
  );
}
