"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { GraduationCap } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AnnouncementsPanel } from "@/components/catalog/Announcements";
import { catalogError, itemHref } from "@/components/catalog/catalog-format";
import { ReviewItLink, useFinishedUnreviewed } from "@/components/catalog/FinishedReview";
import { WithdrawnBadge } from "@/components/catalog/Withdrawn";
import { SourceBadge } from "@/components/common/SourceBadge";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { FeaturePage, pageActionClass } from "@/components/layout/FeaturePage";
import { StudyScene } from "@/components/study/StudyScene";
import { leaveItem } from "@/lib/catalog-api";
import { confirmAction } from "@/lib/confirm";
import { getAssignedTask, listAssignedCourses, listAssignedTasks, type AssignedCourse, type AssignedTask } from "@/lib/tasks-api";
import { navigateTask } from "@/lib/workspace-scope";
import { Button } from "@/shared/ui/Button";
import { NameCell, ProgressCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { LoadingCard, LoadingRows } from "@/shared/ui/LoadingRows";
import { LearnerLessonDetail } from "./LearnerLessonDetail";
import { KIND_LABEL, STATE_LABEL, STATE_TONE } from "./task-format";

/** A course one joined, or a lesson that belongs to none (handed over, older). */
interface JoinedRow {
  key: string;
  title: string;
  course?: AssignedCourse;
  lesson?: AssignedTask;
  done: number;
  total: number;
  next?: AssignedTask;
}

const studyHref = (row: JoinedRow, task?: AssignedTask) =>
  row.course
    ? `/tasks?course=${encodeURIComponent(row.course.id)}${task ? `&task=${encodeURIComponent(task.key)}` : ""}`
    : `/tasks?tab=joined&task=${encodeURIComponent((task ?? row.lesson)?.key ?? "")}`;

/**
 * Courses one joined (prototype learning.html, 「课程」, and study.html#course):
 * the list with the chosen course beside it, and — once `?course=` or `?task=`
 * names one — the course itself, lesson by lesson, with the tutor at hand.
 */
export default function JoinedCourses() {
  const { t } = useTranslation();
  const params = useSearchParams();
  const courseId = params.get("course");
  const taskKey = params.get("task");
  const [courses, setCourses] = useState<AssignedCourse[] | null>(null);
  const [tasks, setTasks] = useState<AssignedTask[]>([]);
  const [error, setError] = useState("");
  const [reads, setReads] = useState(0);
  const reload = useCallback(() => setReads((n) => n + 1), []);
  useEffect(() => {
    let alive = true;
    // A course list that cannot be read must not hide the lessons, nor the other way round.
    Promise.allSettled([listAssignedCourses(), listAssignedTasks()]).then(([nextCourses, nextTasks]) => {
      if (!alive) return;
      const failed = [nextCourses, nextTasks].find((result) => result.status === "rejected");
      setError(failed ? (failed.reason instanceof Error ? t(failed.reason.message) : String(failed.reason)) : "");
      setCourses((previous) => (nextCourses.status === "fulfilled" ? nextCourses.value : previous ?? []));
      if (nextTasks.status === "fulfilled") setTasks(nextTasks.value);
    });
    return () => {
      alive = false;
    };
  }, [reads, t]);

  const rows = useMemo<JoinedRow[]>(() => {
    if (!courses) return [];
    const inCourses = new Set(courses.flatMap((course) => course.tasks.map((task) => task.key)));
    return [
      ...courses.map((course) => ({
        key: `course:${course.id}`,
        title: course.title,
        course,
        done: course.tasks.filter((task) => task.state === "completed").length,
        total: course.tasks.length,
        next: course.tasks.find((task) => task.state === "open"),
      })),
      ...tasks.filter((task) => !inCourses.has(task.key)).map((task) => ({
        key: `task:${task.key}`,
        title: task.title,
        lesson: task,
        done: task.state === "completed" ? 1 : 0,
        total: 1,
        next: task.state === "open" ? task : undefined,
      })),
    ];
  }, [courses, tasks]);

  const named = courseId || taskKey
    ? rows.find((row) => (courseId ? row.course?.id === courseId : (row.course?.tasks ?? []).some((task) => task.key === taskKey) || row.lesson?.key === taskKey))
    : undefined;
  if ((courseId || taskKey) && courses === null) return <FeaturePage><LoadingRows><LoadingCard /></LoadingRows></FeaturePage>;
  if (named) return <CourseStudy key={named.key} row={named} taskKey={taskKey} onChanged={reload} />;
  if (taskKey && !courseId) return <LessonAlone key={taskKey} taskKey={taskKey} onChanged={reload} />;
  return <JoinedTable rows={rows} loading={courses === null} error={error || (courseId ? (t("This course is no longer available.") as string) : "")} onRetry={reload} onChanged={reload} />;
}

/* ── The list ──────────────────────────────────────────────────────────── */

function JoinedTable({ rows, loading, error, onRetry, onChanged }: { rows: JoinedRow[]; loading: boolean; error: string; onRetry: () => void; onChanged: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const columns = useMemo<Column<JoinedRow>[]>(() => [
    {
      key: "name", header: t("Name"), sort: (row) => row.title,
      cell: (row) => (
        <NameCell
          title={<>{row.title}{row.course?.unavailable || row.course?.unlisted ? <span className="ml-2 align-middle"><WithdrawnBadge unavailable={row.course.unavailable} /></span> : null}</>}
          detail={[row.course ? t("Course") : t(KIND_LABEL[row.lesson!.kind]), (row.course ?? row.lesson)?.provenance.name].filter(Boolean).join(" · ")}
        />
      ),
    },
    {
      key: "progress", header: t("Progress so far"), phone: "second", sort: (row) => (row.total ? row.done / row.total : 0),
      cell: (row) => <ProgressCell value={row.total ? row.done / row.total : 0} label={t("{{done}} / {{total}} done", { done: row.done, total: row.total })} />,
    },
    { key: "next", header: t("Next step"), hideBelow: "lg", className: "max-w-[260px]", cell: (row) => <span className="line-clamp-2">{row.next?.title ?? <span className="text-[var(--muted-foreground)]">{row.total && row.done === row.total ? t("Finished") : "—"}</span>}</span> },
  ], [t]);
  const filters = useMemo<ListFilter<JoinedRow>[]>(() => [
    {
      key: "state", label: t("How far"), any: t("Whatever stage"),
      options: [{ value: "new", label: t("Not started") }, { value: "doing", label: t("In progress") }, { value: "done", label: t("Finished") }],
      test: (row, value) => (row.total > 0 && row.done === row.total ? "done" : row.done ? "doing" : "new") === value,
    },
  ], [t]);
  return (
    <ListPage
      title={t("My courses")}
      action={<Link href="/market?kind=course" className={pageActionClass("secondary")}>{t("Find a course in the market")}</Link>}
      error={error}
      onRetry={onRetry}
      loading={loading}
      label={t("My courses")}
      storageKey="courses"
      rowTestId="learner-course"
      rows={rows}
      rowKey={(row) => row.key}
      columns={columns}
      filters={filters}
      search={{ placeholder: t("Search courses and lessons"), text: (row) => [row.title, row.course?.description, ...(row.course?.tasks.map((task) => task.title) ?? [])] }}
      onOpen={(row) => navigateTask(studyHref(row, row.next), router.push)}
      detail={(row) => <JoinedDetail row={row} onChanged={onChanged} />}
      empty={{
        icon: <GraduationCap size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t("You have not joined a course yet"),
        description: t("Courses you join from the learning market appear here."),
        action: <Link href="/market?kind=course" className={pageActionClass("primary")}>{t("Find a course in the market")}</Link>,
      }}
    />
  );
}

function JoinedDetail({ row, onChanged }: { row: JoinedRow; onChanged: () => void }) {
  const { t } = useTranslation();
  const finishedUnreviewed = useFinishedUnreviewed(row.done);
  const { course } = row;
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const leave = async (target: AssignedCourse) => {
    if (!(await confirmAction(t("Leave “{{title}}”? Your answers, mistakes and mastery stay in your subjects, and you can pick up again if you rejoin.", { title: target.title }), t("Leave course")))) return;
    setLeaving(true);
    setError("");
    try {
      await leaveItem("course", target.id);
      onChanged();
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setLeaving(false);
    }
  };
  if (!course) return <div className="p-4">{row.lesson ? <LearnerLessonDetail task={row.lesson} onChanged={onChanged} /> : null}</div>;
  return (
    <div data-testid="learner-course-detail">
      <DetailHead title={course.title} meta={[t("Course"), course.provenance.name].filter(Boolean).join(" · ")}>
        {!course.unavailable && row.total > 0 ? (
          <Link href={studyHref(row, row.next ?? course.tasks[0])} className={pageActionClass("primary")}>
            {row.done === row.total ? t("Look back") : row.done ? t("Continue learning") : t("Start learning")}
          </Link>
        ) : null}
        {!course.unavailable ? <Link href={itemHref("course", course.id)} className={pageActionClass("secondary")}>{t("Course introduction")}</Link> : null}
      </DetailHead>
      {course.unavailable ? (
        // Audit fix B §2: kept among what one learns, with why, instead of vanishing.
        <p className="border-b border-[var(--border-soft)] px-5 py-3 text-[13px] text-[var(--muted-foreground)]">
          {course.unavailable === "taken_down" ? t("This course was taken down. Your learning records are kept.") : t("Its author withdrew this course. Your learning records are kept.")}
        </p>
      ) : finishedUnreviewed("course", course.id) ? (
        <div className="border-b border-[var(--border-soft)] px-5 py-3"><ReviewItLink kind="course" id={course.id} /></div>
      ) : null}
      {course.description ? (
        <DetailSection title={t("About it")}><p className="whitespace-pre-line text-[13px] leading-relaxed text-[var(--ink-secondary)]">{course.description}</p></DetailSection>
      ) : null}
      <DetailSection title={t("Lessons")} note={t("{{done}} / {{total}} done", { done: row.done, total: row.total })}>
        <LessonList row={row} disabled={Boolean(course.unavailable)} />
      </DetailSection>
      {!course.unavailable ? <div className="px-5 py-4 empty:hidden"><AnnouncementsPanel kind="course" itemId={course.id} /></div> : null}
      <div className="px-5 pb-5 pt-4">
        <Button variant="danger" size="sm" disabled={leaving} onClick={() => void leave(course)}>{t("Leave course")}</Button>
        {error ? <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}

function LessonList({ row, disabled }: { row: JoinedRow; disabled: boolean }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t("Lessons")} className="space-y-1">
      {row.course?.tasks.map((task, index) => {
        const body = (
          <>
            <span aria-hidden="true" className="dt-map-point mt-[3px]" data-state={task.state === "completed" ? "ok" : task.key === row.next?.key ? "cur" : "todo"} />
            <span className="min-w-0 flex-1">{index + 1}. {task.title}</span>
            <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">{t(task.state === "open" ? KIND_LABEL[task.kind] : STATE_LABEL[task.state])}</span>
          </>
        );
        const shape = "-mx-2 flex items-start gap-2.5 rounded-sm px-2 py-1.5 text-[13px]";
        return <li key={task.key}>{disabled ? <span className={shape}>{body}</span> : <Link href={studyHref(row, task)} className={`${shape} hover:bg-[var(--surface-hover)]`}>{body}</Link>}</li>;
      })}
    </ol>
  );
}

/* ── One course, lesson by lesson ──────────────────────────────────────── */

function CourseStudy({ row, taskKey, onChanged }: { row: JoinedRow; taskKey: string | null; onChanged: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const lessons = row.course?.tasks ?? (row.lesson ? [row.lesson] : []);
  const [changed, setChanged] = useState<AssignedTask | null>(null);
  const current = lessons.find((task) => task.key === taskKey) ?? row.next ?? lessons[0];
  const shown = changed?.key === current?.key ? changed : current;
  const at = current ? lessons.indexOf(current) : -1;
  const following = at >= 0 ? lessons[at + 1] : undefined;
  const go = (task: AssignedTask) => router.push(studyHref(row, task), { scroll: false });
  const unavailable = row.course?.unavailable;
  return (
    <StudyScene
      title={shown ? (lessons.length > 1 ? t("Lesson {{count}}: {{title}}", { count: at + 1, title: shown.title }) : shown.title) : row.title}
      meta={
        <>
          {row.course ? <span>{row.course.title}</span> : null}
          <SourceBadge provenance={(row.course ?? row.lesson!).provenance} />
          {lessons.length > 1 ? <span>{t("{{done}} / {{total}} done", { done: row.done, total: row.total })}</span> : null}
          {shown ? <span className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${STATE_TONE[shown.state]}`}>{t(STATE_LABEL[shown.state])}</span> : null}
        </>
      }
      actions={<Link href="/tasks" className="dt-link px-1">{t("All courses")}</Link>}
      steps={lessons.length > 1 ? lessons.map((task) => ({
        key: task.key,
        label: task.title,
        state: task.key === current?.key ? "now" as const : task.state === "completed" ? "done" as const : "todo" as const,
        onSelect: () => go(task),
      })) : undefined}
      focus={{ title: shown ? `${row.title} · ${shown.title}` : row.title, detail: shown?.description }}
    >
      {unavailable ? (
        <p className="mb-4 rounded-md border border-[var(--border-soft)] bg-[var(--card)] px-4 py-3 text-[13px] text-[var(--muted-foreground)]">
          {unavailable === "taken_down" ? t("This course was taken down. Your learning records are kept.") : t("Its author withdrew this course. Your learning records are kept.")}
        </p>
      ) : null}
      {shown ? (
        <LearnerLessonDetail key={shown.key} task={shown} heading={false} onChanged={(next) => { setChanged(next); onChanged(); }}
          following={following ? <Button variant="secondary" onClick={() => go(following)}>{t("Next lesson: {{title}}", { title: following.title })}</Button> : null} />
      ) : (
        <p className="py-10 text-center text-[14px] text-[var(--muted-foreground)]">{t("No lessons yet.")}</p>
      )}
      {row.course && !unavailable ? <div className="mt-4 empty:hidden"><AnnouncementsPanel kind="course" itemId={row.course.id} /></div> : null}
    </StudyScene>
  );
}

/** A link to a lesson that is in none of one's courses: read it by itself, or say it is gone. */
function LessonAlone({ taskKey, onChanged }: { taskKey: string; onChanged: () => void }) {
  const { t } = useTranslation();
  const [task, setTask] = useState<AssignedTask | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let alive = true;
    getAssignedTask(taskKey).then((next) => alive && setTask(next)).catch(() => alive && setGone(true));
    return () => {
      alive = false;
    };
  }, [taskKey]);
  if (task) return <CourseStudy row={{ key: task.key, title: task.title, lesson: task, done: 0, total: 1 }} taskKey={taskKey} onChanged={onChanged} />;
  return (
    <FeaturePage>
      {gone ? (
        <div className="py-16 text-center">
          <p role="alert" className="text-[15px] font-semibold">{t("This lesson is no longer available.")}</p>
          <Link href="/tasks" className="dt-link mt-2 inline-block">{t("All courses")}</Link>
        </div>
      ) : <LoadingRows><LoadingCard /></LoadingRows>}
    </FeaturePage>
  );
}
