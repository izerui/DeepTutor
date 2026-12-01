"use client";

import { pageGridClass } from '@/components/layout/FeaturePage'
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import CourseAssistantPanel from "@/components/courses/CourseAssistantPanel";
import CourseConventions from "@/components/courses/CourseConventions";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { useCourseStudySession } from "@/hooks/useCourseStudySession";
import CourseDialog from "@/components/courses/CourseDialog";
import CourseNextStep from "@/components/courses/CourseNextStep";
import CourseProgress from "@/components/courses/CourseProgress";
import CourseResources from "@/components/courses/CourseResources";
import CourseSyllabus from "@/components/courses/CourseSyllabus";
import OrganizedSessionList from "@/components/courses/OrganizedSessionList";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  attachCourseResource,
  deleteCourse,
  detachCourseResource,
  getCourseState,
  listCourses,
  setCourseSyllabus,
  setSyllabusUnitCovered,
  updateCourse,
  type CourseResourceKind,
  type CourseState,
  type StudyCourse,
} from "@/lib/courses-api";
import {
  deleteSession,
  listAllSessions,
  updateSessionOrganization,
  updateSessionTitle,
  type SessionOrganizationPatch,
  type SessionSummary,
} from "@/lib/session-api";

export default function CourseDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ courseId: string }>();
  const courseId = String(params.courseId || "");
  const [course, setCourse] = useState<StudyCourse | null>(null);
  const [courses, setCourses] = useState<StudyCourse[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [state, setState] = useState<CourseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextCourses, nextSessions, nextState] = await Promise.all([
        listCourses({ force: true }),
        listAllSessions({ force: true }),
        // The aggregate reaches across five subsystems, so one of them being
        // unavailable must not take the page with it — the tiles below render
        // their own empty state from a null.
        getCourseState(courseId, { force: true }).catch(() => null),
      ]);
      setCourses(nextCourses);
      setCourse(nextCourses.find((item) => item.id === courseId) ?? null);
      setSessions(nextSessions);
      setState(nextState);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  // The embedded course assistant: resume this subject's latest course-study
  // conversation, or open a fresh one bound to the subject.
  const assistant = useCourseStudySession(courseId, loading ? null : sessions);
  const prefillInputRef = useRef<((text: string) => void) | null>(null);
  const askAssistant = useCallback((prompt: string) => {
    if (prompt) prefillInputRef.current?.(prompt);
  }, []);

  // The assistant's course_edit tool changes the syllabus and materials on the
  // server; when a turn settles, re-read the subject so the right column follows.
  const [refreshing, setRefreshing] = useState(false);
  const wasStreamingRef = useRef(false);
  useEffect(() => {
    const was = wasStreamingRef.current;
    wasStreamingRef.current = assistant.isStreaming;
    if (!was || assistant.isStreaming) return;
    let alive = true;
    setRefreshing(true);
    void Promise.all([
      getCourseState(courseId, { force: true }).catch(() => null),
      listCourses({ force: true }).catch(() => null),
      listAllSessions({ force: true }).catch(() => null),
    ])
      .then(([nextState, nextCourses, nextSessions]) => {
        if (!alive) return;
        if (nextState) setState(nextState);
        if (nextSessions) setSessions(nextSessions);
        if (nextCourses) {
          setCourses(nextCourses);
          setCourse(nextCourses.find((item) => item.id === courseId) ?? null);
        }
      })
      .finally(() => alive && setRefreshing(false));
    return () => {
      alive = false;
    };
  }, [assistant.isStreaming, courseId]);

  const courseSessions = useMemo(
    () =>
      sessions.filter((session) => session.preferences?.course_id === courseId),
    [courseId, sessions],
  );
  const activeSessions = useMemo(
    () => courseSessions.filter((session) => !session.preferences?.archived),
    [courseSessions],
  );
  const archivedSessions = useMemo(
    () => courseSessions.filter((session) => session.preferences?.archived),
    [courseSessions],
  );

  const patchSession = useCallback(
    async (sessionId: string, patch: SessionOrganizationPatch) => {
      await updateSessionOrganization(sessionId, patch);
      await load();
    },
    [load],
  );

  const renameSession = useCallback(
    async (sessionId: string, title: string) => {
      await updateSessionTitle(sessionId, title);
      await load();
    },
    [load],
  );

  const attachResource = useCallback(
    async (input: {
      kind: CourseResourceKind;
      ref_id: string;
      label: string;
    }) => {
      await attachCourseResource(courseId, input);
      await load();
    },
    [courseId, load],
  );

  const detachResource = useCallback(
    async (resourceId: string) => {
      await detachCourseResource(courseId, resourceId);
      await load();
    },
    [courseId, load],
  );

  const saveInstructions = useCallback(
    async (instructions: string) => {
      const updated = await updateCourse(courseId, { instructions });
      setCourse(updated);
    },
    [courseId],
  );

  const saveSyllabus = useCallback(
    async (units: { id?: string; title: string; topics: string[] }[]) => {
      await setCourseSyllabus(courseId, units);
      await load();
    },
    [courseId, load],
  );

  const toggleUnit = useCallback(
    async (unitId: string, covered: boolean) => {
      await setSyllabusUnitCovered(courseId, unitId, covered);
      await load();
    },
    [courseId, load],
  );

  const setArchived = useCallback(
    async (archived: boolean) => {
      const updated = await updateCourse(courseId, {
        status: archived ? "archived" : "active",
      });
      setCourse(updated);
    },
    [courseId],
  );

  const removeSession = useCallback(
    async (sessionId: string) => {
      if (!window.confirm(t("Permanently delete this chat, its tutor threads, and the files generated in them? This cannot be undone."))) return;
      await deleteSession(sessionId);
      await load();
    },
    [load, t],
  );

  const confirmDelete = useCallback(async () => {
    if (!course) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await deleteCourse(course.id);
      router.push("/courses");
    } catch (error) {
      setDeleteError(
        error instanceof Error && error.message
          ? error.message
          : t("Delete failed"),
      );
    } finally {
      setDeleteBusy(false);
    }
  }, [course, router, t]);

  if (loading) {
    return (
      <div className="space-y-4" aria-label={t("Loading subject")}>
        <div className="h-10 w-64 animate-pulse rounded bg-[var(--muted)]" />
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--card)]" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-16 text-center">
        <BookOpen className="mx-auto text-[var(--muted-foreground)]" />
        <h1 className="mt-4 font-serif text-xl font-semibold">
          {t("Subject not found")}
        </h1>
        <Link
          href="/courses"
          className="mt-3 inline-block text-sm text-[var(--primary)]"
        >
          {t("Back to my subjects")}
        </Link>
      </div>
    );
  }

  const rootCount = activeSessions.filter(
    (session) => !session.preferences?.parent_session_id,
  ).length;

  return (
    <div className="flex h-full min-h-0">
      <aside
        aria-label={t("My subjects") as string}
        className="hidden w-[232px] shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-[var(--border)] px-3.5 py-4 lg:flex"
      >
        <div className="flex items-center justify-between px-2 pb-2.5 text-[13px] text-[var(--muted-foreground)]">
          <Link href="/courses" className="hover:text-[var(--foreground)]">
            {t("My subjects")}
          </Link>
        </div>
        {courses
          .filter((item) => item.status !== "archived" || item.id === courseId)
          .map((item) => {
            const active = item.id === courseId;
            return (
              <Link
                key={item.id}
                href={`/courses/${encodeURIComponent(item.id)}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border border-[var(--border)] bg-[var(--card)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
                    : "hover:bg-[var(--secondary)]"
                }`}
              >
                <TutorFace kind={faceForKey(item.id)} size={34} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">
                    {item.name}
                  </span>
                  {item.description ? (
                    <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                      {item.description}
                    </span>
                  ) : null}
                </span>
              </Link>
            );
          })}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b border-[var(--border)] px-5 py-3">
          <Link
            href="/courses"
            aria-label={t("My subjects") as string}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] lg:hidden"
          >
            <ArrowLeft size={17} strokeWidth={1.8} />
          </Link>
          <TutorFace kind={faceForKey(course.id)} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-serif text-[20px] font-bold leading-tight text-[var(--foreground)]">
                {course.name}
              </h1>
              {course.status === "archived" ? (
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--muted-foreground)]">
                  {t("Archived")}
                </span>
              ) : null}
            </div>
            <p className="truncate text-[12.5px] text-[var(--muted-foreground)]">
              {course.description || t("A focused home for this subject.")}
              {" · "}
              {t("{{count}} active conversations", { count: rootCount })}
            </p>
          </div>
          <div className="shrink-0">

          <div className="relative flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              aria-label={t("Subject actions")}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={15} />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-10 z-20 w-40 rounded-xl border border-[var(--border)] bg-[var(--popover)] p-1.5 text-[12px] shadow-xl">
                <Link
                  // Carries the course's declared starting mode, so "a new chat
                  // in this course" opens the way this course is studied rather
                  // than in whatever mode the composer was last left in.
                  href={`/chat?course=${encodeURIComponent(course.id)}${
                    course.default_capability
                      ? `&capability=${encodeURIComponent(course.default_capability)}`
                      : ""
                  }`}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--muted)]"
                >
                  <MessageSquarePlus size={13} /> {t("New subject chat")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--muted)]"
                >
                  <Pencil size={13} /> {t("Edit subject")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void setArchived(course.status !== "archived");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--muted)]"
                >
                  <Archive size={13} />{" "}
                  {course.status === "archived"
                    ? t("Restore subject")
                    : t("Archive subject")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDeleteError(null);
                    setDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--destructive)] hover:bg-[var(--muted)]"
                >
                  <Trash2 size={13} /> {t("Delete subject")}
                </button>
              </div>
            ) : null}
          </div>
        
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 xl:flex-row xl:overflow-hidden">
          <div className="flex min-h-[440px] min-w-0 flex-col xl:min-h-0 xl:w-[460px] xl:shrink-0">
            <CourseAssistantPanel
              courseName={course.name}
              ready={assistant.ready}
              onNewConversation={assistant.startNewConversation}
              prefillInputRef={prefillInputRef}
            />
          </div>

          <div
            aria-label={t("Subject overview") as string}
            className="min-w-0 flex-1 rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4 md:p-5 xl:min-h-0 xl:overflow-y-auto"
          >
            {refreshing ? (
              <p role="status" className="mb-3 text-[12px] text-[var(--muted-foreground)]">
                {t("Updating…")}
              </p>
            ) : null}
            <CourseNextStep
              state={state}
              courseId={courseId}
              onAskAssistant={askAssistant}
            />

            <div className="mt-4">
              <CourseProgress state={state} courseId={courseId} />
            </div>

            <div className="mt-4">
              <CourseSyllabus
                state={state}
                onSave={saveSyllabus}
                onToggle={toggleUnit}
              />
            </div>

            <div className={`mt-4 ${pageGridClass(2)}`}>
              <CourseResources
                courseId={course.id}
                resources={state?.resources ?? []}
                onAttach={attachResource}
                onDetach={detachResource}
              />
              <CourseConventions
                instructions={course.instructions}
                agentNotes={course.agent_notes}
                onSave={saveInstructions}
              />
            </div>

            <section className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
              <div className="flex items-center justify-between px-2 pb-2">
                <div>
                  <h2 className="font-serif text-[17px] font-semibold">
                    {t("Conversations")}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                    {t(
                      "Tutor threads stay nested under the conversation they came from.",
                    )}
                  </p>
                </div>
              </div>
              <OrganizedSessionList
                sessions={activeSessions}
                courses={courses}
                activeSessionId={null}
                emptyLabel={t("No conversations in this subject")}
                onSelect={(sessionId) => router.push(`/chat/${sessionId}`)}
                onRename={renameSession}
                onDelete={removeSession}
                onOrganize={patchSession}
              />
            </section>

            {archivedSessions.length > 0 ? (
              <details className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-2 py-1 text-[13px] font-medium">
                  <Archive size={14} />
                  {t("Archived conversations")}
                  <span className="text-[11px] font-normal text-[var(--muted-foreground)]">
                    {archivedSessions.length}
                  </span>
                </summary>
                <OrganizedSessionList
                  sessions={archivedSessions}
                  courses={courses}
                  activeSessionId={null}
                  onSelect={(sessionId) => router.push(`/chat/${sessionId}`)}
                  onRename={renameSession}
                  onDelete={removeSession}
                  onOrganize={patchSession}
                />
              </details>
            ) : null}
          </div>
        </div>
      </div>

      <CourseDialog
        open={editOpen}
        course={course}
        onClose={() => setEditOpen(false)}
        onSave={async (input) => {
          const updated = await updateCourse(course.id, input);
          setCourse(updated);
          setCourses((previous) =>
            previous.map((item) => (item.id === updated.id ? updated : item)),
          );
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        title={t("Delete subject?")}
        confirmLabel={t("Delete subject")}
        tone="danger"
        busy={deleteBusy}
        busyLabel={t("Deleting…")}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      >
        {t(
          "Conversations will not be deleted. They will move to Unclassified.",
        )}
        {deleteError ? (
          <p role="alert" className="mt-2 text-[var(--destructive)]">
            {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
