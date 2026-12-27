"use client";

import { ArrowDown, ArrowUp, Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
import { LoadingRows } from "@/shared/ui/LoadingRows";
import { Skeleton } from "@/shared/ui/Skeleton";
import { SourceBadge } from "@/components/common/SourceBadge";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { ItemMark } from "@/components/common/Marks";
import { catalogError, itemHref } from "@/components/catalog/catalog-format";
import { AnnouncementsPanel } from "@/components/catalog/Announcements";
import { leaveItem } from "@/lib/catalog-api";
import { ReviewItLink, useFinishedUnreviewed } from "@/components/catalog/FinishedReview";
import { ListingPanel } from "@/components/catalog/ListingPanel";
import { WithdrawnBadge } from "@/components/catalog/Withdrawn";
import {
  addCourseTask,
  archiveCourse,
  createCourse,
  deleteCourse,
  getCourse,
  handOverCourse,
  listAssignedCourses,
  listMyCourses,
  listMyTasks,
  publishCourse,
  updateCourse,
  type AssignedCourse,
  type AssignedTask,
  type CourseDetail,
  type CourseSummary,
  type MyTask,
  type TaskKind,
} from "@/lib/tasks-api";

import { serverMessage } from "@/lib/server-message";

import { HandOverPanel } from "./HandOver";
import { LessonEditor } from "./LessonEditor";
import { AddExistingLessons } from "./AddExistingLessons";
import { KIND_LABEL, STATE_LABEL, STATE_TONE } from "./task-format";

const STATUS_LABEL = { draft: "Draft", published: "Published", archived: "Withdrawn" } as const;
const errorText = (err: unknown, t: (key: string, values?: Record<string, unknown>) => string) =>
  err instanceof Error ? serverMessage(err.message, t) : String(err);

/**
 * One's own courses: lessons in an order (spec 2026-11-03 batch 2 §5); a
 * lesson opens beside its course (spec 2026-11-06 §1).
 */
export function CourseAuthorView({
  isAdmin,
  initialLesson = null,
  initialCourse = null,
  createRequest = 0,
  onCreateHandled,
  onLessonMissing,
}: {
  isAdmin: boolean;
  /** ``?edit=``: one's own course to open. */
  initialCourse?: string | null;
  /** ``?task=``: one's own lesson to open. */
  initialLesson?: string | null;
  /** That lesson is not one's own: look for it among what one joined. */
  onLessonMissing?: () => void;
  /** Bumped by the page header's "Create a course": focus the title field. */
  createRequest?: number;
  /** Called once the request is served, so it is not served again on a remount. */
  onCreateHandled?: () => void;
}) {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(initialCourse);
  const [lesson, setLesson] = useState<string | null>(initialLesson);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  // One's lessons that no course holds (made before courses, or taken out of one).
  const [loose, setLoose] = useState<MyTask[]>([]);
  const titleInput = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(() => {
    listMyCourses().then(setCourses).catch((err) => setError(errorText(err, t)));
    listMyTasks()
      .then((rows) => setLoose(rows.filter((task) => !task.course_id)))
      .catch(() => setLoose([]));
  }, [t]);
  useEffect(refresh, [refresh]);
  useEffect(() => {
    if (!createRequest) return;
    titleInput.current?.focus();
    onCreateHandled?.();
  }, [createRequest, onCreateHandled]);

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-3">
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          createCourse(title.trim())
            .then((created) => { setTitle(""); setSelected(created.id); refresh(); })
            .catch((err) => setError(errorText(err, t)));
        }}>
          <input ref={titleInput} className={inputClass} value={title} maxLength={200} placeholder={t("New course title")}
            onChange={(e) => setTitle(e.target.value)} />
          <button type="submit" className={primaryClass} disabled={!title.trim()} aria-label={t("Create")}>
            <Plus size={14} />
          </button>
        </form>
        {error && <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>}
        {courses === null ? (
          <LoadingRows count={3} className="space-y-1">
            <div className="flex items-center gap-3 px-3 py-2">
              <Skeleton className="size-9 animate-none rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4 animate-none" />
                <Skeleton className="h-2.5 w-1/2 animate-none" />
              </div>
            </div>
          </LoadingRows>
        ) : courses.length === 0 ? (
          <p className="text-[13px] text-[var(--muted-foreground)]">
            {t("No courses yet. A course puts its lessons in order.")}
          </p>
        ) : (
          <ul className="space-y-1">
            {courses.map((course) => (
              <li key={course.id}>
                <button type="button" onClick={() => { setSelected(course.id); setLesson(null); }}
                  aria-current={selected === course.id ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-[14px] ${selected === course.id ? "dt-content-selected" : "hover:bg-muted"}`}>
                  <ItemMark id={`course:${course.id}`} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[var(--foreground)]">{course.title}</span>
                    <span className="text-[12px] text-[var(--muted-foreground)]">
                      {t(STATUS_LABEL[course.status])} · {t("{{count}} lessons", { count: course.task_count })}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {loose.length > 0 && (
          <section className="space-y-1 pt-2" aria-labelledby="lessons-in-no-course" data-testid="lessons-in-no-course">
            <h2 id="lessons-in-no-course" className="px-1 text-[13px] font-semibold text-[var(--foreground)]">
              {t("Lessons in no course")}
            </h2>
            <p className="px-1 text-[12px] text-[var(--muted-foreground)]">
              {t("Add them to a course from the course editor, or open one to delete or withdraw it.")}
            </p>
            <ul className="space-y-1">
              {loose.map((task) => (
                <li key={task.id}>
                  <button type="button" onClick={() => { setSelected(null); setLesson(task.id); }}
                    aria-current={lesson === task.id ? "page" : undefined}
                    className={`w-full rounded-sm px-3 py-2 text-left text-[14px] ${lesson === task.id ? "dt-content-selected" : "hover:bg-muted"}`}>
                    <span className="block truncate font-medium text-[var(--foreground)]">{task.title}</span>
                    <span className="text-[12px] text-[var(--muted-foreground)]">
                      {t(KIND_LABEL[task.kind])} · {t(STATUS_LABEL[task.status])}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
      <section className="min-w-0">
        {lesson ? (
          <div className="space-y-3" data-testid="lesson-in-course">
            <button type="button" className={actionClass} onClick={() => setLesson(null)}>
              {selected ? t("Back to the course") : t("Back")}
            </button>
            <LessonEditor key={lesson} taskId={lesson} onChanged={refresh}
              onDeleted={() => { setLesson(null); refresh(); }}
              onLoaded={(task) => task.course_id && setSelected((current) => current ?? task.course_id)}
              onMissing={onLessonMissing} />
          </div>
        ) : selected ? (
          <CourseEditor key={selected} courseId={selected} isAdmin={isAdmin} onChanged={refresh}
            onOpenTask={setLesson} onDeleted={() => { setSelected(null); refresh(); }} />
        ) : courses !== null && courses.length === 0 ? (
          // Nothing created yet. The header's "Create a course" and the title
          // field beside this are the ways in; a third button here only moved
          // focus to that field.
          <div className="flex h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border)] text-[13px] text-[var(--muted-foreground)]" data-testid="created-courses-empty">
            <p>{t("You have not created a course yet. Give it a title, then add lessons.")}</p>
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-[13px] text-[var(--muted-foreground)]">
            {t("Pick a course or create one.")}
          </div>
        )}
      </section>
    </div>
  );
}

function CourseEditor({
  courseId,
  isAdmin,
  onChanged,
  onDeleted,
  onOpenTask,
}: {
  courseId: string;
  isAdmin: boolean;
  onChanged: () => void;
  onDeleted: () => void;
  onOpenTask: (taskId: string) => void;
}) {
  const { t } = useTranslation();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [mine, setMine] = useState<MyTask[]>([]);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<TaskKind>("practice_set");
  const [newTitle, setNewTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCourse(courseId).then(setCourse).catch((err) => setError(errorText(err, t)));
    listMyTasks().then(setMine).catch(() => setMine([]));
  }, [courseId, t]);

  const run = async (action: () => Promise<CourseDetail | unknown>): Promise<boolean> => {
    setBusy(true);
    setError("");
    try {
      const next = await action();
      if (next && typeof next === "object" && "tasks" in next) setCourse(next as CourseDetail);
      else setCourse(await getCourse(courseId));
      onChanged();
      return true;
    } catch (err) {
      setError(errorText(err, t));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!course) return error ? <p role="alert" className="text-[12px] text-destructive">{error}</p> : null;
  const editable = course.status !== "archived";
  const ids = course.tasks.map((task) => task.id);
  const move = (index: number, by: number) => {
    const next = [...ids];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    void run(() => updateCourse(course.id, { task_ids: next }));
  };
  const kinds: TaskKind[] = ["practice_set", "mastery_path", "book", "note"];

  return (
    // Prototype courses.html, "Created": the course and its lessons in the middle,
    // its publishing state and actions in a column beside them.
    <fieldset disabled={busy} className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]" data-testid="course-editor">
    <div className="min-w-0 space-y-4 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5">
      {course.status === "published" && (
        // Prototype courses.html: "课程编辑 / 学习报告" at the top of a published course.
        <nav aria-label={t("Course views")} className={SEGMENT_TRACK_CLASS}>
          <Link href={`/mine?edit=${encodeURIComponent(course.id)}`} aria-current="page" className={segmentTabClass(true)}>
            {t("Course editing")}
          </Link>
          {/* Platform batch 3 §1: how its learners are doing. */}
          <Link href={`/reports?kind=course&id=${encodeURIComponent(course.id)}`} className={segmentTabClass(false)}>
            {t("Learning report")}
          </Link>
        </nav>
      )}
      <div className="space-y-1">
        <input aria-label={t("Course title")} className={`${inputClass} text-[15px] font-semibold`} defaultValue={course.title}
          disabled={!editable}
          onBlur={(e) => e.target.value.trim() && e.target.value !== course.title && void run(() => updateCourse(course.id, { title: e.target.value.trim() }))} />
      </div>
      <textarea aria-label={t("Course description")} placeholder={t("Course description")} rows={3} className={inputClass}
        defaultValue={course.description} disabled={!editable}
        onBlur={(e) => e.target.value !== course.description && void run(() => updateCourse(course.id, { description: e.target.value }))} />

      <div className="space-y-2">
        <h3 id={`lessons-${course.id}`} className="text-[14px] font-semibold text-[var(--foreground)]">{t("Lessons in order")}</h3>
        <p className="text-[12px] text-[var(--muted-foreground)]">
          {t("The order is a suggestion; learners can take the lessons in any order.")}
        </p>
        {course.tasks.length === 0 ? (
          <p className="text-[13px] text-[var(--muted-foreground)]">{t("No lessons yet.")}</p>
        ) : (
          <ol className="space-y-2" aria-labelledby={`lessons-${course.id}`}>
            {course.tasks.map((task, index) => (
              <li key={task.id} className="flex items-center gap-3 rounded-lg border border-[var(--border-soft)] px-4 py-3 text-[13px]">
                <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--border)] text-[12px] tabular-nums text-[var(--muted-foreground)]">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <button type="button" className="block max-w-full truncate text-left text-[14px] font-medium text-[var(--foreground)] hover:underline" onClick={() => onOpenTask(task.id)}>
                    {task.title}
                  </button>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
                    <span className="rounded-full border border-[var(--border)] px-1.5 py-px">{t(KIND_LABEL[task.kind])}</span>
                    {t(STATUS_LABEL[task.status])}
                  </span>
                </span>
                {/* Audit fix B §5: learners see this lesson closed until it asks for something else. */}
                {task.target_archived && (
                  <span className="rounded-full bg-warning-surface px-1.5 py-0.5 text-[12px] font-medium text-warning-foreground"
                    data-testid="lesson-target-archived">
                    {t("You archived what this lesson asks for; learners cannot open it.")}
                  </span>
                )}
                {editable && (
                  <>
                    <button type="button" aria-label={t("Move up")} disabled={index === 0} onClick={() => move(index, -1)} className="disabled:opacity-30">
                      <ArrowUp size={13} />
                    </button>
                    <button type="button" aria-label={t("Move down")} disabled={index === ids.length - 1} onClick={() => move(index, 1)} className="disabled:opacity-30">
                      <ArrowDown size={13} />
                    </button>
                    <button type="button" aria-label={t("Remove from course")}
                      onClick={() => void run(() => updateCourse(course.id, { task_ids: ids.filter((x) => x !== task.id) }))}>
                      <X size={13} />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
        {editable && (
          <form className="flex flex-wrap items-center gap-2 rounded-sm bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] p-2" data-testid="course-new-task" onSubmit={(event) => {
            event.preventDefault();
            const name = newTitle.trim();
            setNewTitle("");
            void run(() => addCourseTask(course.id, kind, name));
          }}>
            <select aria-label={t("Kind of lesson")} className={`${inputClass} w-auto`} value={kind} onChange={(e) => setKind(e.target.value as TaskKind)}>
              {kinds.map((k) => <option key={k} value={k}>{t(KIND_LABEL[k])}</option>)}
            </select>
            <input className={`${inputClass} w-56`} value={newTitle} maxLength={200} placeholder={t("New lesson title")}
              onChange={(e) => setNewTitle(e.target.value)} />
            <button type="submit" className={primaryClass} disabled={!newTitle.trim()}>{t("Add new lesson")}</button>
          </form>
        )}
        {editable && (
          <button type="button" className={`${actionClass} inline-flex items-center gap-1.5`} onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden />
            {t("Add an existing lesson")}
          </button>
        )}
        {adding && (
          <AddExistingLessons
            lessons={mine}
            courseLessonIds={ids}
            onAdd={(picked) => run(() => updateCourse(course.id, { task_ids: [...ids, ...picked] }))}
            onClose={() => setAdding(false)}
          />
        )}
      </div>
    </div>

    <aside aria-label={t("Publishing")} className="min-w-0 space-y-4 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5">
      <h3 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--foreground)]">
        {t("Publishing")}
        <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">{t(STATUS_LABEL[course.status])}</span>
      </h3>
      {course.status === "draft" && (
        <>
          <p className="text-[12px] text-[var(--muted-foreground)]">
            {t("Publishing also publishes its draft lessons. Nobody receives the course until they join from the learning market; list it here once it is published.")}
          </p>
        </>
      )}
      {course.status === "published" && <ListingPanel kind="course" itemId={course.id} onChanged={onChanged} />}
      {course.status === "published" && (
        <>
          {/* Platform batch 3 §1, §3: how its learners are doing, and announcements to them. */}
          <AnnouncementsPanel kind="course" itemId={course.id} canPost />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {course.status === "draft" && (
          <button type="button" className={primaryClass} disabled={course.tasks.length === 0}
            onClick={() => void run(() => publishCourse(course.id))}>
            {t("Publish")}
          </button>
        )}
        {course.status === "published" && (
          <button type="button" className={actionClass}
            onClick={() => void confirmAction(t("Withdraw this course? Its lessons stay with the learners."), t("Withdraw")).then((yes): unknown => yes && run(() => archiveCourse(course.id)))}>
            {t("Withdraw")}
          </button>
        )}
        {course.status === "draft" && (
          <button type="button" className={actionClass}
            onClick={() => void confirmAction(t("Delete this course? Its lessons are kept."), t("Delete"))
              .then((yes) => (yes ? deleteCourse(course.id).then(onDeleted) : undefined)).catch((err) => setError(errorText(err, t)))}>
            {t("Delete")}
          </button>
        )}
      </div>
      {/* Traceability #5: what an administrator holds goes to a learner. */}
      {isAdmin && <HandOverPanel handOver={(recipientId) => handOverCourse(course.id, recipientId)} onDone={onDeleted} />}
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    </aside>
    </fieldset>
  );
}

/** The courses one joined, each with its tasks in order. */
export function LearnerCourses({
  courseId,
  openTaskKey = null,
  onOpenTask,
  reload = 0,
  onLoaded,
  selectedKey = null,
  autoOpen = false,
}: {
  /** ``?course=`` (a notification's link): that course is shown open. */
  courseId: string | null;
  /** ``?task=``: the course holding that lesson is shown open. */
  openTaskKey?: string | null;
  onOpenTask: (task: AssignedTask) => void;
  /** Changes when one of the learner's lessons changed: read the courses again. */
  reload?: number;
  onLoaded?: (courses: AssignedCourse[]) => void;
  /** The lesson shown beside the list, marked in it. */
  selectedKey?: string | null;
  /** Open the first unfinished lesson of the chosen course when none of its lessons is shown. */
  autoOpen?: boolean;
}) {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<AssignedCourse[]>([]);
  const [open, setOpen] = useState<string | null>(courseId);
  // A new ``?course=`` opens that course, also when already on this page.
  const [seen, setSeen] = useState(courseId);
  if (courseId !== seen) {
    setSeen(courseId);
    setOpen(courseId);
  }
  // Spec 2026-11-11 §2: a finished course one has not reviewed asks for a review.
  const finishedUnreviewed = useFinishedUnreviewed(reload);
  // Prototype courses.html: "Leave course" in the chosen course's header.
  const [left, setLeft] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");
  const leaveCourse = async (course: AssignedCourse) => {
    if (!(await confirmAction(t("Leave “{{title}}”? Your answers, mistakes and mastery stay in your subjects, and you can pick up again if you rejoin.", { title: course.title }), t("Leave course")))) return;
    setLeaving(true);
    setLeaveError("");
    try {
      await leaveItem("course", course.id);
      setOpen(null);
      setLeft((n) => n + 1);
    } catch (err) {
      setLeaveError(catalogError(err, t));
    } finally {
      setLeaving(false);
    }
  };
  useEffect(() => {
    listAssignedCourses()
      .catch(() => [] as AssignedCourse[])
      .then((rows) => {
        setCourses(rows);
        onLoaded?.(rows);
        const holder = openTaskKey ? rows.find((course) => course.tasks.some((task) => task.key === openTaskKey)) : undefined;
        if (holder) setOpen((current) => current ?? holder.id);
      });
  }, [reload, left, onLoaded, openTaskKey]);
  // Prototype courses.html: the first course is open until another is chosen.
  const active = courses.find((course) => course.id === open) ?? courses[0];
  const shown = active?.tasks.some((task) => task.key === selectedKey) ?? false;
  const first = active && (active.tasks.find((task) => task.state === "open") ?? active.tasks[0]);
  useEffect(() => {
    if (autoOpen && !shown && first && !openTaskKey) onOpenTask(first);
  }, [autoOpen, shown, first, openTaskKey, onOpenTask]);
  if (!courses.length || !active) return null;
  const doneOf = (course: AssignedCourse) => course.tasks.filter((task) => task.state === "completed").length;
  const activeDone = doneOf(active);
  return (
    <section className="grid min-w-0 gap-4 md:grid-cols-[240px_minmax(0,1fr)]" aria-label={t("Courses")} data-testid="learner-courses">
      {/* Prototype courses.html, left: the courses one joined, with how far one got. */}
      <nav aria-label={t("Joined courses")} className="min-w-0 space-y-1">
        <p className="px-1 pb-1 text-[12px] text-[var(--muted-foreground)]">{t("Joined courses")}</p>
        {courses.map((course) => {
          const done = doneOf(course);
          const current = course.id === active.id;
          return (
            <button key={course.id} type="button" aria-current={current ? "true" : undefined} data-testid="learner-course"
              onClick={() => setOpen(course.id)}
              className={`flex w-full min-w-0 items-start gap-3 rounded-lg border-l-[3px] px-3 py-2.5 text-left transition-colors ${
                current ? "border-[var(--primary)] bg-[var(--selected)]" : "border-transparent hover:bg-[var(--muted)]"
              }`}>
              <ItemMark id={`course:${course.id}`} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">{course.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
                  <span>{t("{{done}} / {{total}} done", { done, total: course.tasks.length })}</span>
                  {course.unavailable && (
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]" data-testid="course-unavailable">
                      {t("Course no longer available")}
                    </span>
                  )}
                  {/* Polish batch §1: out of the market by its author; still studied. */}
                  {!course.unavailable && course.unlisted && <WithdrawnBadge unavailable={null} />}
                </span>
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden>
                  <span className="block h-full rounded-full bg-[var(--brand)]"
                    style={{ width: `${course.tasks.length ? Math.round((done / course.tasks.length) * 100) : 0}%` }} />
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Middle: the chosen course and its lessons in its author's order. */}
      <div className="min-w-0 space-y-3">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="min-w-0 text-[20px] font-semibold leading-snug text-[var(--foreground)]">{active.title}</h2>
          <SourceBadge provenance={active.provenance} />
          <span className="ml-auto flex items-center gap-3">
            <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-[var(--muted)] sm:block" aria-hidden>
              <span className="block h-full rounded-full bg-[var(--brand)]"
                style={{ width: `${active.tasks.length ? Math.round((activeDone / active.tasks.length) * 100) : 0}%` }} />
            </span>
            {!active.unavailable && (
              <Link href={itemHref("course", active.id)}
                className="inline-flex h-8 items-center rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--border-hover)]">
                {t("Course introduction")}
              </Link>
            )}
            <button type="button" disabled={leaving} onClick={() => void leaveCourse(active)}
              className="inline-flex h-8 items-center rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium text-destructive hover:border-[var(--border-hover)] disabled:cursor-not-allowed disabled:opacity-50">
              {t("Leave course")}
            </button>
          </span>
        </header>
        {leaveError && <p role="alert" className="text-[12px] text-destructive">{leaveError}</p>}
        {!active.unavailable && finishedUnreviewed("course", active.id) && <ReviewItLink kind="course" id={active.id} />}
        {active.unavailable && (
          // Audit fix B §2: kept among what one learns, with why, instead of vanishing.
          <p className="text-[12px] text-[var(--muted-foreground)]">
            {active.unavailable === "taken_down"
              ? t("This course was taken down. Your learning records are kept.")
              : t("Its author withdrew this course. Your learning records are kept.")}
          </p>
        )}
        {active.description && <p className="whitespace-pre-line text-[13px] text-[var(--muted-foreground)]">{active.description}</p>}
        {!active.unavailable && <AnnouncementsPanel kind="course" itemId={active.id} />}
        <div className="overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--card)]">
          <p className="flex items-baseline gap-2 border-b border-[var(--border-soft)] px-4 py-3">
            <span className="text-[14px] font-semibold text-[var(--foreground)]">{t("Lessons")}</span>
            <span className="text-[12px] text-[var(--muted-foreground)]">{t("In the order its author set")}</span>
          </p>
          <ol aria-label={t("Lessons")}>
            {active.tasks.map((task, index) => {
              const picked = task.key === selectedKey;
              const finished = task.state === "completed";
              return (
                <li key={task.key} className="border-b border-[var(--border-soft)] last:border-b-0">
                  <button type="button" aria-current={picked ? "true" : undefined} onClick={() => onOpenTask(task)}
                    className={`flex w-full min-w-0 items-center gap-3 border-l-[3px] px-4 py-3 text-left transition-colors ${
                      picked ? "border-[var(--primary)] bg-[var(--selected)]" : "border-transparent hover:bg-[var(--muted)]"
                    }`}>
                    <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] tabular-nums ${
                      finished
                        ? "bg-[var(--success)] text-[var(--primary-foreground)]"
                        : picked
                          ? "border-2 border-[var(--primary)] text-[var(--primary)]"
                          : "border border-[var(--border)] text-[var(--muted-foreground)]"
                    }`}>
                      {finished ? <Check size={14} /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">{task.title}</span>
                      <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                        {t(KIND_LABEL[task.kind])}
                        {task.target_title ? ` · ${task.target_title}` : ""}
                        {task.target_archived ? ` · ${t("Archived by its author")}` : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium ${STATE_TONE[task.state]}`}>{t(STATE_LABEL[task.state])}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** On the learner's own course shelf: the courses they joined, kept apart from their own. */
export function LearningCoursesLink() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<AssignedCourse[]>([]);
  useEffect(() => {
    // What one can still open; taken-down or withdrawn courses stay under "Learning" only.
    listAssignedCourses().then((rows) => setCourses(rows.filter((course) => !course.unavailable))).catch(() => setCourses([]));
  }, []);
  if (!courses.length) return null;
  return (
    <section className="mb-6 space-y-2" data-testid="learning-courses">
      <h2 className="text-[13px] font-semibold">{t("Courses I am learning")}</h2>
      <ul className="flex flex-wrap gap-2">
        {courses.map((course) => (
          <li key={course.id}>
            <Link href={`/tasks?course=${encodeURIComponent(course.id)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[13px] hover:border-[var(--ring)]">
              {course.title}
              <SourceBadge provenance={course.provenance} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
