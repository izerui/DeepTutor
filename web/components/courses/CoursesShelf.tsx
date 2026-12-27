"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, ArchiveRestore, ArrowRight, BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import CourseDialog, { type StartingPoint } from "@/components/courses/CourseDialog";
import { present } from "@/components/courses/CourseNextStep";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { confirmAction } from "@/lib/confirm";
import { createCourse, deleteCourse, getCourseState, listCourses, updateCourse, type CourseState, type StudyCourse } from "@/lib/courses-api";
import { notify } from "@/lib/notifications";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { formatRelativeTime } from "@/lib/relative-time";
import { listAllSessions, type SessionSummary } from "@/lib/session-api";
import { browserPath } from "@/lib/workspace-scope";
import { NameCell, ProgressCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";

interface SubjectRow {
  key: string;
  course: StudyCourse;
  /** Null while it is being read, or when it could not be. */
  state: CourseState | null;
  mastered: number;
  total: number;
  conversations: number;
  lastActive: number | null;
}

const failure = (error: unknown, fallback: string) => (error instanceof Error && error.message ? error.message : fallback);

/**
 * "By subject" (docs/design/prototype/learning.html): every subject the
 * learner is carrying, how much of its paths is mastered and what is due, with
 * the chosen subject's next step, material and paths beside it. Subjects put
 * away are a filter, not a second list: everything in them is still there.
 */
export default function CoursesShelf() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [courses, setCourses] = useState<StudyCourse[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [states, setStates] = useState<Record<string, CourseState>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reads, setReads] = useState(0);
  // ``?create=1`` (the subject page's "New") opens the new-subject dialog.
  const search = useSearchParams();
  const [dialogOpen, setDialogOpen] = useState(() => search?.get("create") === "1");

  useEffect(() => {
    let alive = true;
    Promise.all([listCourses({ force: true }), listAllSessions({ force: true })])
      .then(([nextCourses, nextSessions]) => {
        if (!alive) return;
        setError(null);
        setCourses(nextCourses);
        setSessions(nextSessions);
        for (const course of nextCourses) {
          if (course.status === "archived") continue;
          getCourseState(course.id)
            .then((state) => alive && setStates((previous) => ({ ...previous, [course.id]: state })))
            .catch(() => undefined);
        }
      })
      .catch((reason: unknown) => alive && setError(failure(reason, t("Subjects could not load"))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [reads, t]);

  const rows = useMemo<SubjectRow[]>(() => {
    const open = sessions.filter((session) => !session.preferences?.archived && !session.preferences?.parent_session_id);
    return courses.map((course) => {
      const state = states[course.id] ?? null;
      const paths = state?.mastery?.paths ?? [];
      const own = sessions.filter((session) => session.preferences?.course_id === course.id);
      return {
        key: course.id,
        course,
        state,
        mastered: paths.reduce((sum, path) => sum + path.objectives_mastered, 0),
        total: paths.reduce((sum, path) => sum + path.objectives_total, 0),
        conversations: open.filter((session) => session.preferences?.course_id === course.id).length,
        lastActive: own.length ? Math.max(...own.map((session) => Number(session.updated_at ?? 0))) : null,
      };
    }).sort((a, b) => Number(a.course.status === "archived") - Number(b.course.status === "archived"));
  }, [courses, sessions, states]);

  const columns = useMemo<Column<SubjectRow>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (row) => row.course.name,
      cell: (row) => (
        <NameCell
          icon={<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-xxs" style={{ background: row.course.color }} />}
          title={<>{row.course.name}{row.course.status === "archived" ? <span className="ml-2 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">{t("Archived")}</span> : null}</>}
          detail={row.course.description || t("{{count}} materials", { count: row.course.resources.length })}
        />
      ),
    },
    {
      key: "progress", header: t("Mastered knowledge points"), phone: "second", sort: (row) => (row.total ? row.mastered / row.total : null),
      cell: (row) => <ProgressCell value={row.total ? row.mastered / row.total : null} label={`${row.mastered} / ${row.total}`} />,
    },
    {
      key: "wrong", header: t("Not right yet"), align: "right", hideBelow: "lg", sort: (row) => row.state?.question_bank?.wrong ?? null,
      cell: (row) => row.state?.question_bank?.wrong || "—",
    },
    { key: "chats", header: t("Conversations"), align: "right", hideBelow: "xl", sort: (row) => row.conversations, cell: (row) => row.conversations || "—" },
    {
      key: "last", header: t("Last studied"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]",
      sort: (row) => row.lastActive, cell: (row) => (row.lastActive ? formatRelativeTime(row.lastActive, i18n.language) : "—"),
    },
  ], [i18n.language, t]);
  const filters = useMemo<ListFilter<SubjectRow>[]>(() => {
    const archived = courses.some((course) => course.status === "archived");
    return [{
      key: "state", label: t("Status"), any: t("All subjects"),
      options: archived ? [{ value: "active", label: t("In progress") }, { value: "archived", label: t("Archived") }] : [],
      test: (row, value) => (row.course.status === "archived") === (value === "archived"),
    }];
  }, [courses, t]);

  const patch = useCallback((course: StudyCourse, status: "active" | "archived") => {
    const apply = (to: "active" | "archived") =>
      updateCourse(course.id, { status: to }).then((next) => {
        setCourses((previous) => previous.map((item) => (item.id === course.id ? { ...item, ...next, status: to } : item)));
      });
    const failed = (reason: unknown) => notify(failure(reason, t("Update failed")), { tone: "error" });
    apply(status).then(() => {
      notify(t(status === "archived" ? "“{{name}}” is archived" : "“{{name}}” is back", { name: course.name }), {
        action: { label: t("Undo"), run: () => void apply(status === "archived" ? "active" : "archived").catch(failed) },
      });
    }).catch(failed);
  }, [t]);
  const remove = useCallback(async (course: StudyCourse) => {
    const sure = await confirmAction({
      title: t("Delete “{{name}}”?", { name: course.name }) as string,
      body: t("Conversations will not be deleted. They will move to Unclassified.") as string,
      confirmLabel: t("Delete subject") as string,
    });
    if (!sure) return;
    try {
      await deleteCourse(course.id);
      setCourses((previous) => previous.filter((item) => item.id !== course.id));
      notify(t("“{{name}}” is deleted", { name: course.name }));
    } catch (reason) {
      notify(failure(reason, t("Delete failed")), { tone: "error" });
    }
  }, [t]);

  const saveCourse = useCallback(
    async (input: { name: string; description: string; color: string; default_capability: string; default_persona: string; starting_point?: StartingPoint }) => {
      const { starting_point: startingPoint, ...fields } = input;
      const course = await createCourse(fields);
      setCourses((previous) => [...previous, course]);
      // "Create and agree the outline with the tutor": open the subject with
      // its course assistant already asked to plan it.
      window.location.assign(browserPath(`/courses/${encodeURIComponent(course.id)}${startingPoint ? `?plan=${startingPoint}` : ""}`));
    },
    [],
  );
  const create = (
    <button type="button" onClick={() => setDialogOpen(true)} className={pageActionClass("primary")}>
      <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
      {t(courses.length ? "New subject" : "Create your first subject")}
    </button>
  );

  return (
    <>
      <ListPage
        title={t("My subjects")}
        titleId="courses-shelf-title"
        action={loading || error || !courses.length ? null : create}
        error={error}
        onRetry={() => setReads((n) => n + 1)}
        loading={loading}
        label={t("My subjects")}
        storageKey="subjects"
        rowTestId="subject-row"
        rows={rows}
        rowKey={(row) => row.key}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search subjects"), text: (row) => [row.course.name, row.course.description, ...(row.state?.mastery?.paths ?? []).map((path) => path.name)] }}
        onOpen={(row) => router.push(`/courses/${encodeURIComponent(row.course.id)}`)}
        detail={(row) => <SubjectDetail row={row} onStatus={patch} onDelete={(course) => void remove(course)} />}
        empty={{
          icon: <BookOpen size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("You have no subjects yet"),
          description: t("One subject's material, paths, notes and conversations, all in one place."),
          action: create,
        }}
      />
      <CourseDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={saveCourse} />
    </>
  );
}

function SubjectDetail({ row, onStatus, onDelete }: { row: SubjectRow; onStatus: (course: StudyCourse, status: "active" | "archived") => void; onDelete: (course: StudyCourse) => void }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { course, state } = row;
  const href = `/courses/${encodeURIComponent(course.id)}`;
  const archived = course.status === "archived";
  const step = state?.next_steps?.[0];
  const shown = step ? present(step, t, course.id) : null;
  // Due reviews and open mistakes read as their count; the rest as their headline.
  const counted = step && ["practice_review", "path_review", "open_mistakes"].includes(step.kind);
  const what = shown ? (counted ? shown.detail : shown.headline) : "";
  const paths = state?.mastery?.paths ?? [];
  const recent = state?.sessions?.recent ?? [];
  return (
    <div data-testid="subject-card">
      <DetailHead title={course.name} meta={course.description || t("A focused home for this subject.")}>
        <Link href={href} className={pageActionClass("primary")}>{t(archived ? "Open this subject" : "Start studying this subject")}</Link>
        {!archived ? <Link href={`/chat?course=${encodeURIComponent(course.id)}&capability=course_study`} className={pageActionClass("secondary")}>{t("Chat")}</Link> : null}
        <MoreMenu
          label={t("Subject actions")}
          items={[
            { key: "edit", label: t("Edit subject"), icon: <Pencil size={14} aria-hidden="true" />, href: `${href}?edit=1` },
            archived
              ? { key: "restore", label: t("Bring it back"), icon: <ArchiveRestore size={14} aria-hidden="true" />, onSelect: () => onStatus(course, "active") }
              : { key: "archive", label: t("Archive subject"), icon: <Archive size={14} aria-hidden="true" />, onSelect: () => onStatus(course, "archived") },
            { key: "delete", label: t("Delete subject"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: () => onDelete(course) },
          ]}
        />
      </DetailHead>
      {shown && !archived ? (
        <DetailSection title={t("Recommended next")}>
          <p className={`text-[14px] font-medium ${step?.kind === "open_mistakes" ? "text-destructive-text" : counted ? "text-warning-foreground" : ""}`}>{what}</p>
          {!counted && shown.detail ? <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">{shown.detail}</p> : null}
          {shown.action ? (
            // The recommendation is also the way in: one click lands where it
            // points, already asking the right question.
            <button type="button" data-testid="subject-next-step" aria-label={`${t("Recommended next")}: ${what} · ${shown.action.label}`}
              onClick={() => {
                if (!shown.action) return;
                if (shown.action.prompt) setPendingPrompt(shown.action.prompt, shown.action.scope);
                router.push(shown.action.href);
              }}
              className="dt-link mt-2 inline-flex items-center gap-1">
              {shown.action.label}
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          ) : null}
        </DetailSection>
      ) : null}
      {paths.length > 0 ? (
        <DetailSection title={t("Mastery Path")} note={`${row.mastered} / ${row.total}`}>
          <ul className="space-y-3">
            {paths.map((path) => {
              const percent = path.objectives_total ? Math.round((path.objectives_mastered / path.objectives_total) * 100) : 0;
              return (
                <li key={path.path_id} className="text-[13px]">
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate">{path.name}</span>
                    <span className="text-[12px] text-[var(--muted-foreground)]">{path.objectives_mastered} / {path.objectives_total}</span>
                  </span>
                  <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--muted)]"><span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} /></span>
                  {path.weak_points.length ? <span className="mt-1 block text-[12px] text-[var(--muted-foreground)]">{t("Weak: {{names}}", { names: path.weak_points.slice(0, 3).join(", ") })}</span> : null}
                </li>
              );
            })}
          </ul>
        </DetailSection>
      ) : null}
      <DetailSection title={t("In this subject")}>
        <dl className="space-y-1.5 text-[13px]">
          {[
            [t("Materials"), course.resources.length],
            [t("Conversations"), row.conversations],
            [t("Not right yet"), state?.question_bank?.wrong ?? 0],
          ].map(([name, value]) => (
            <div key={String(name)} className="flex justify-between gap-3"><dt className="text-[var(--muted-foreground)]">{name}</dt><dd className="font-medium">{value}</dd></div>
          ))}
        </dl>
        {course.resources.length === 0 ? <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">{t("Attach its textbook, then let DeepTutor plan from there.")}</p> : null}
      </DetailSection>
      {recent.length > 0 ? (
        <DetailSection title={t("Recently asked")}>
          <ul className="space-y-1">
            {recent.slice(0, 4).map((session) => (
              <li key={session.session_id}>
                <Link href={`/chat/${encodeURIComponent(session.session_id)}`} className="-mx-2 flex items-baseline gap-2 rounded-sm px-2 py-1.5 text-[13px] hover:bg-[var(--surface-hover)]">
                  <span className="min-w-0 flex-1 truncate">{session.title || t("New Chat")}</span>
                  <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">{formatRelativeTime(session.updated_at, i18n.language)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </DetailSection>
      ) : null}
    </div>
  );
}
