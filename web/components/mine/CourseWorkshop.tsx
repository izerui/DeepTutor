"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AnnouncementsPanel } from "@/components/catalog/Announcements";
import { itemHref } from "@/components/catalog/catalog-format";
import { ListingPanel } from "@/components/catalog/ListingPanel";
import { UnderTabs } from "@/components/layout/AreaTabs";
import { PAGE_TITLE_CLASS, PageContainer, pageActionClass } from "@/components/layout/FeaturePage";
import { LearningErrorState, LearningSkeleton } from "@/components/learning/LearningShell";
import { AddExistingLessons } from "@/components/tasks/AddExistingLessons";
import { HandOverPanel } from "@/components/tasks/HandOver";
import { LessonEditor } from "@/components/tasks/LessonEditor";
import { KIND_LABEL } from "@/components/tasks/task-format";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { confirmAction } from "@/lib/confirm";
import { notify } from "@/lib/notifications";
import { serverMessage } from "@/lib/server-message";
import {
  addCourseTask, archiveCourse, deleteCourse, getCourse, handOverCourse, listMyTasks, publishCourse, updateCourse,
  type CourseDetail, type MyTask, type TaskKind, type TaskSummary,
} from "@/lib/tasks-api";
import { Button } from "@/shared/ui/Button";
import { DataTable, NameCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, ListDetail } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";
import Tooltip from "@/shared/ui/Tooltip";
import { PageTitle } from "@/components/layout/PageTitle";

const STATUS: Record<CourseDetail["status"], { label: string; tone: string }> = {
  draft: { label: "Draft", tone: "bg-[var(--muted)] text-[var(--ink-secondary)]" },
  published: { label: "Published", tone: "bg-success-surface text-success-foreground" },
  archived: { label: "Withdrawn", tone: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
};
const KINDS: readonly TaskKind[] = ["practice_set", "mastery_path", "book", "note"];
type Tab = "lessons" | "about" | "notices" | "listing";

/**
 * One course being made (docs/design/prototype/editor.html): its lessons in
 * order with the chosen one's form beside them; how it introduces itself, its
 * announcements and the market on their own tabs. Everything saves as one goes.
 */
export default function CourseWorkshop({ courseId, lessonId, onLeave }: { courseId: string; lessonId: string | null; onLeave: () => void }) {
  const { t } = useTranslation();
  const { isAdmin } = useAuthStatus();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [mine, setMine] = useState<MyTask[]>([]);
  const [tab, setTab] = useState<Tab>("lessons");
  const [chosen, setChosen] = useState<string | null>(lessonId);
  const [open, setOpen] = useState(Boolean(lessonId));
  const [adding, setAdding] = useState<"new" | "existing" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const errorText = useCallback((reason: unknown) => (reason instanceof Error ? serverMessage(reason.message, t) : String(reason)), [t]);
  const refresh = useCallback(() => {
    getCourse(courseId).then((next) => { setCourse(next); setError(""); }).catch((reason) => setError(errorText(reason)));
    listMyTasks().then(setMine).catch(() => setMine([]));
  }, [courseId, errorText]);
  useEffect(refresh, [refresh]);
  const close = useCallback(() => setOpen(false), []);

  const run = useCallback(async (work: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    try {
      const next = await work();
      setCourse(next && typeof next === "object" && "tasks" in next ? (next as CourseDetail) : await getCourse(courseId));
      setError("");
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    } finally {
      setBusy(false);
    }
  }, [courseId, errorText]);

  const lessons = useMemo(() => course?.tasks ?? [], [course]);
  const ids = useMemo(() => lessons.map((lesson) => lesson.id), [lessons]);
  const editable = course ? course.status !== "archived" : false;
  const move = useCallback((index: number, by: number) => {
    const next = [...ids];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setFlash(ids[index]);
    setChosen(ids[index]);
    void run(() => updateCourse(courseId, { task_ids: next }));
  }, [courseId, ids, run]);
  const takeOut = useCallback((lesson: TaskSummary) => {
    const before = ids;
    void run(() => updateCourse(courseId, { task_ids: before.filter((id) => id !== lesson.id) })).then((ok) => {
      if (ok) notify(t("“{{title}}” is out of the course", { title: lesson.title }), { action: { label: t("Undo"), run: () => void run(() => updateCourse(courseId, { task_ids: before })) } });
    });
  }, [courseId, ids, run, t]);

  const columns = useMemo<Column<TaskSummary>[]>(() => [
    {
      key: "name", header: t("Lesson"),
      cell: (lesson) => (
        <NameCell
          icon={<span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--muted)] text-[12px] tabular-nums text-[var(--ink-secondary)]">{ids.indexOf(lesson.id) + 1}</span>}
          title={lesson.title}
          detail={lesson.target_archived
            // Audit fix B §5: learners see this lesson closed until it asks for something else.
            ? <span className="text-warning-foreground" data-testid="lesson-target-archived">{t("You archived what this lesson asks for; learners cannot open it.")}</span>
            : lesson.target_title || lesson.description}
        />
      ),
    },
    { key: "kind", header: t("Kind"), phone: "second", cell: (lesson) => <span className="rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium">{t(KIND_LABEL[lesson.kind])}</span> },
    { key: "state", header: t("Status"), hideBelow: "lg", cell: (lesson) => <span className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS[lesson.status].tone}`}>{t(STATUS[lesson.status].label)}</span> },
    {
      key: "order", header: t("Order"), align: "right", phone: "end",
      cell: (lesson) => {
        const index = ids.indexOf(lesson.id);
        return editable ? (
          <span className="inline-flex">
            {([[-1, "Move up", ArrowUp], [1, "Move down", ArrowDown]] as const).map(([by, label, Icon]) => (
              <Tooltip key={label} label={t(label) as string}>
                <button type="button" aria-label={`${t(label)}: ${lesson.title}`} disabled={busy || index + by < 0 || index + by >= ids.length} onClick={() => move(index, by)}
                  className="grid h-8 w-8 place-items-center rounded-sm text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-30">
                  <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </Tooltip>
            ))}
          </span>
        ) : null;
      },
    },
  ], [busy, editable, ids, move, t]);

  if (!course) {
    return (
      <PageContainer>
        <Back onLeave={onLeave} />
        {error ? <LearningErrorState message={error} onRetry={refresh} /> : <div className="mt-4"><LearningSkeleton count={4} /></div>}
      </PageContainer>
    );
  }

  const current = lessons.find((lesson) => lesson.id === chosen) ?? lessons[0];
  const tabs: [Tab, string, number?][] = [
    ["lessons", t("Lessons"), lessons.length],
    ["about", t("About it")],
    ...(course.status === "published" ? ([["notices", t("Announcements")]] as [Tab, string][]) : []),
    ["listing", t("Market and withdrawal")],
  ];
  const remove = async () => {
    if (!(await confirmAction(t("Delete this course? Its lessons are kept."), t("Delete")))) return;
    deleteCourse(course.id).then(onLeave).catch((reason) => setError(errorText(reason)));
  };
  const withdraw = async () => {
    if (await confirmAction(t("Withdraw this course? Its lessons stay with the learners."), t("Withdraw"))) void run(() => archiveCourse(course.id));
  };

  return (
    <ListDetail
      open={open}
      onClose={close}
      closeLabel={t("Close") as string}
      detailLabel={t("Lesson") as string}
      detail={tab === "lessons" && current ? (
        <div key={current.id} className="dt-change" data-testid="lesson-in-course">
          <DetailHead title={t("Lesson {{count}}: {{title}}", { count: ids.indexOf(current.id) + 1, title: current.title })} meta={t("Saves as you go")} />
          <div className="p-5">
            <LessonEditor taskId={current.id} onChanged={refresh} onDeleted={() => { setChosen(null); refresh(); }} />
            {editable ? (
              <button type="button" onClick={() => takeOut(current)} className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-[var(--muted-foreground)] hover:text-[var(--destructive)]">
                <Trash2 size={14} aria-hidden="true" />{t("Remove from course")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    >
      <PageContainer data-testid="course-editor">
        <Back onLeave={onLeave} />
        <header data-page-header className="dt-page-header mb-4 mt-2 flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <PageTitle className={PAGE_TITLE_CLASS}>{course.title}</PageTitle>
            <span className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS[course.status].tone}`}>{t(STATUS[course.status].label)}</span>
          </div>
          <div data-page-actions className="flex shrink-0 flex-wrap items-center gap-2">
            {course.status === "published" ? (
              <Link href={`/reports?kind=course&id=${encodeURIComponent(course.id)}`} className={pageActionClass("secondary")}>{t("Learning report")}</Link>
            ) : null}
            {course.status === "draft" ? (
              <Button variant="primary" disabled={busy || lessons.length === 0} onClick={() => void run(() => publishCourse(course.id))}>{t("Publish")}</Button>
            ) : course.status === "published" ? (
              <Link href={itemHref("course", course.id)} className={pageActionClass("secondary")}>{t("See what learners see")}</Link>
            ) : null}
            <MoreMenu label={t("More actions")} items={[
              course.status === "published" && { key: "withdraw", label: t("Withdraw"), danger: true, onSelect: () => void withdraw() },
              course.status === "draft" && { key: "delete", label: t("Delete"), danger: true, onSelect: () => void remove() },
            ]} />
          </div>
        </header>
        {course.status === "draft" ? (
          <p className="mb-4 rounded-md border border-[var(--border-soft)] bg-[var(--card)] px-4 py-3 text-[13px] text-[var(--muted-foreground)]">
            {t("Publishing also publishes its draft lessons. Nobody receives the course until they join from the learning market; list it here once it is published.")}
          </p>
        ) : null}
        {error ? <LearningErrorState message={error} onRetry={refresh} /> : null}
        <UnderTabs className="mb-4" label={t("Course views")} items={tabs.map(([key, label, count]) => ({ key, label, count: count || null, active: tab === key, onSelect: () => setTab(key) }))} />
        {tab === "lessons" ? (
          <>
            {lessons.length ? (
              <DataTable label={t("Lessons in order")} storageKey="lessons" rows={lessons} rowKey={(lesson) => lesson.id} columns={columns} rowTestId="course-lesson"
                selectedKey={current?.id} flashKey={flash} onSelect={(lesson) => { setChosen(lesson.id); setOpen(true); }}
                note={t("The order is a suggestion; learners can take the lessons in any order.")} />
            ) : (
              <p className="rounded-lg border border-dashed border-[var(--border)] px-6 py-10 text-center text-[14px] text-[var(--muted-foreground)]">{t("No lessons yet. Add the first one below.")}</p>
            )}
            {editable ? (
              adding === "new" ? (
                <NewLesson busy={busy} onCancel={() => setAdding(null)} onAdd={async (kind, title) => {
                  const before = new Set(ids);
                  let added: string | undefined;
                  const ok = await run(async () => {
                    const next = await addCourseTask(course.id, kind, title);
                    added = next.tasks.find((lesson) => !before.has(lesson.id))?.id;
                    return next;
                  });
                  if (!ok) return;
                  setAdding(null);
                  if (added) { setChosen(added); setFlash(added); setOpen(true); }
                }} />
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setAdding("new")}><Plus size={14} aria-hidden="true" />{t("Add a lesson")}</Button>
                  <Button variant="secondary" onClick={() => setAdding("existing")}>{t("Add an existing lesson")}</Button>
                </div>
              )
            ) : null}
            {adding === "existing" ? (
              <AddExistingLessons lessons={mine} courseLessonIds={ids} onAdd={(picked) => run(() => updateCourse(course.id, { task_ids: [...ids, ...picked] }))} onClose={() => setAdding(null)} />
            ) : null}
          </>
        ) : tab === "about" ? (
          <section className="dt-panel max-w-[760px]"><div className="dt-panel-body space-y-4">
            <label className="block text-[13px] font-medium">
              {t("Course title")}
              <input key={course.title} defaultValue={course.title} disabled={!editable} maxLength={200} className="mt-1.5 h-9 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px] font-normal"
                onBlur={(event) => { const title = event.target.value.trim(); if (title && title !== course.title) void run(() => updateCourse(course.id, { title })); }} />
            </label>
            <label className="block text-[13px] font-medium">
              {t("Course description")}
              <textarea key={course.description} defaultValue={course.description} disabled={!editable} rows={6} className="mt-1.5 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-[14px] font-normal leading-relaxed"
                onBlur={(event) => { if (event.target.value !== course.description) void run(() => updateCourse(course.id, { description: event.target.value })); }} />
            </label>
            <p className="text-[12px] text-[var(--muted-foreground)]">{t("Saves as you go")}</p>
          </div></section>
        ) : tab === "notices" ? (
          <div className="max-w-[760px]"><AnnouncementsPanel kind="course" itemId={course.id} canPost /></div>
        ) : (
          <div className="max-w-[760px] space-y-4">
            {course.status === "published" ? (
              <section className="dt-panel"><div className="dt-panel-body dt-plain-panel"><ListingPanel kind="course" itemId={course.id} onChanged={refresh} /></div></section>
            ) : (
              <p className="text-[14px] text-[var(--muted-foreground)]">{t("It is still a draft. Publish it first; then it can be listed.")}</p>
            )}
            {/* Traceability #5: what an administrator holds goes to a learner. */}
            {isAdmin ? <HandOverPanel handOver={(recipientId) => handOverCourse(course.id, recipientId)} onDone={onLeave} /> : null}
          </div>
        )}
      </PageContainer>
    </ListDetail>
  );
}

function Back({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onLeave} className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
      <ArrowLeft size={14} aria-hidden="true" />{t("What I made")}
    </button>
  );
}

function NewLesson({ busy, onAdd, onCancel }: { busy: boolean; onAdd: (kind: TaskKind, title: string) => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<TaskKind>("practice_set");
  const [title, setTitle] = useState("");
  return (
    <form data-testid="course-new-task" onSubmit={(event) => { event.preventDefault(); if (title.trim()) onAdd(kind, title.trim()); }}
      className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-3">
      <select aria-label={t("Kind of lesson") as string} value={kind} onChange={(event) => setKind(event.target.value as TaskKind)} className="h-9 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px]">
        {KINDS.map((value) => <option key={value} value={value}>{t(KIND_LABEL[value])}</option>)}
      </select>
      <input autoFocus value={title} maxLength={200} placeholder={t("New lesson title") as string} aria-label={t("New lesson title") as string} onChange={(event) => setTitle(event.target.value)}
        className="h-9 min-w-[200px] flex-1 rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px]" />
      <Button type="submit" variant="primary" disabled={busy || !title.trim()}>{t("Add new lesson")}</Button>
      <Button variant="ghost" onClick={onCancel}>{t("Cancel")}</Button>
    </form>
  );
}
