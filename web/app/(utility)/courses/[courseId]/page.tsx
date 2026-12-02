"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  ListChecks,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Route,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import CourseAssistantPanel from "@/components/courses/CourseAssistantPanel";
import CourseConventions from "@/components/courses/CourseConventions";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { useCourseStudySession } from "@/hooks/useCourseStudySession";
import CourseDialog from "@/components/courses/CourseDialog";
import SubjectOutline from "@/components/courses/subject/SubjectOutline";
import SubjectSidebar from "@/components/courses/subject/SubjectSidebar";
import {
  SUBJECT_STAGES,
  SubjectStageTabs,
  TodayList,
  type SubjectStage,
} from "@/components/courses/subject/SubjectStages";
import { SubjectMistakes, SubjectReview, SubjectStudy } from "@/components/courses/subject/SubjectStageViews";
import { fetchMasteryOverviews, redoProgress, type MasteryPathOverview } from "@/lib/learning-api";
import { masteryTopicRoute } from "@/lib/learning-routes";
import { notify } from "@/lib/notifications";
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
  const [todayOpen, setTodayOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [overviews, setOverviews] = useState<MasteryPathOverview[]>([]);
  const search = useSearchParams();
  // Prototype learn.html: 大纲 / 学习 / 复习 / 错题 / 资料; kept in the address.
  const requestedStage = search?.get("stage") as SubjectStage | null;
  const stage: SubjectStage = requestedStage && SUBJECT_STAGES.includes(requestedStage) ? requestedStage : "outline";
  const setStage = useCallback(
    (next: SubjectStage) => {
      const params = new URLSearchParams(search?.toString() ?? "");
      if (next === "outline") params.delete("stage");
      else params.set("stage", next);
      const query = params.toString();
      router.replace(`/courses/${encodeURIComponent(courseId)}${query ? `?${query}` : ""}`, { scroll: false });
    },
    [courseId, router, search],
  );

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
      fetchMasteryOverviews().then(setOverviews, () => undefined);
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
        <div className="h-10 w-64 animate-pulse rounded-xs bg-[var(--muted)]" />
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

  const mainPath = state?.outline?.find((path) => path.current) ?? state?.outline?.[0];
  const materialsPanel = (
    <CourseResources
      courseId={course.id}
      resources={state?.resources ?? []}
      onAttach={attachResource}
      onDetach={detachResource}
    />
  );
  const conversationsPanel = (
    <>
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
      {archivedSessions.length > 0 ? (
        <details className="mt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-2 py-1 text-[13px] font-medium">
            <Archive size={14} />
            {t("Archived conversations")}
            <span className="text-[12px] font-normal text-[var(--muted-foreground)]">{archivedSessions.length}</span>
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
    </>
  );

  return (
    <div className="flex h-full min-h-0">
      <SubjectSidebar courses={courses} courseId={courseId} overviews={overviews} week={state?.week} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b border-[var(--border)] px-5 py-3">
          <Link
            href="/courses"
            aria-label={t("My subjects") as string}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft size={17} strokeWidth={1.8} />
          </Link>
          <TutorFace kind={faceForKey(course.id)} size={40} />
          <div className="min-w-0 flex-1 basis-40">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-serif text-[20px] font-bold leading-tight text-[var(--foreground)]">
                {course.name}
              </h1>
              {course.status === "archived" ? (
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
                  {t("Archived")}
                </span>
              ) : null}
            </div>
            <p className="truncate text-[12px] text-[var(--muted-foreground)]">
              {[
                course.description || t("A focused home for this subject."),
                mainPath?.confirmed_at
                  ? t("Outline agreed on {{date}}", {
                      date: new Date(mainPath.confirmed_at * 1000).toLocaleDateString(undefined, { month: "long", day: "numeric" }),
                    })
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="shrink-0">
            <SubjectStageTabs state={state} stage={stage} onStage={setStage} />
          </div>
          <div className="relative flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-9 w-9 place-items-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              aria-label={t("Subject actions")}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={17} />
            </button>
            <button
              type="button"
              onClick={() => setTodayOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--primary)] px-4 text-[13.5px] font-medium text-[var(--primary-foreground)] hover:opacity-90"
            >
              <ListChecks size={16} />
              {t("Today's list")}
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-11 z-20 w-52 rounded-lg border border-[var(--border)] bg-[var(--popover)] p-1.5 text-[13px] shadow-xl">
                {mainPath ? (
                  <Link
                    href={masteryTopicRoute(mainPath.path_id)}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-[var(--muted)]"
                  >
                    <Route size={13} /> {t("Edit units and levels")}
                  </Link>
                ) : null}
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
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-[var(--muted)]"
                >
                  <MessageSquarePlus size={13} /> {t("New subject chat")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-[var(--muted)]"
                >
                  <Pencil size={13} /> {t("Edit subject")}
                </button>
                {mainPath ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setResetOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-[var(--muted)]"
                  >
                    <RotateCcw size={13} /> {t("Reset progress")}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void setArchived(course.status !== "archived");
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-[var(--muted)]"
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
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-[var(--destructive)] hover:bg-[var(--muted)]"
                >
                  <Trash2 size={13} /> {t("Delete subject")}
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 xl:flex-row xl:overflow-hidden">
          <div className="flex min-h-[440px] min-w-0 flex-col xl:min-h-0 xl:w-[420px] xl:shrink-0">
            <CourseAssistantPanel
              courseName={course.name}
              ready={assistant.ready}
              onNewConversation={assistant.startNewConversation}
              prefillInputRef={prefillInputRef}
            />
          </div>

          <div
            aria-label={t("Subject overview") as string}
            className="min-w-0 flex-1 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 md:p-5 xl:min-h-0 xl:overflow-y-auto"
          >
            {refreshing ? (
              <p role="status" className="mb-3 text-[12px] text-[var(--muted-foreground)]">
                {t("Updating…")}
              </p>
            ) : null}
            {stage === "outline" ? (
              <SubjectOutline
                state={state}
                courseId={courseId}
                onChanged={() => void load()}
                goalEditor={() => setEditOpen(true)}
                materials={materialsPanel}
                conventions={
                  <CourseConventions
                    instructions={course.instructions}
                    agentNotes={course.agent_notes}
                    onSave={saveInstructions}
                  />
                }
                syllabus={<CourseSyllabus state={state} onSave={saveSyllabus} onToggle={toggleUnit} />}
                conversations={conversationsPanel}
              />
            ) : null}
            {stage === "study" ? <SubjectStudy state={state} courseId={courseId} /> : null}
            {stage === "review" ? <SubjectReview state={state} courseId={courseId} /> : null}
            {stage === "mistakes" ? <SubjectMistakes courseId={courseId} /> : null}
            {stage === "materials" ? materialsPanel : null}
          </div>
        </div>
      </div>

      <TodayList
        open={todayOpen}
        onClose={() => setTodayOpen(false)}
        items={state?.today ?? []}
        courseId={courseId}
        onStage={setStage}
        onAskAssistant={askAssistant}
      />
      <ConfirmDialog
        open={resetOpen}
        title={t("Reset this subject's progress?")}
        confirmLabel={t("Reset progress")}
        tone="danger"
        onCancel={() => setResetOpen(false)}
        onConfirm={async () => {
          if (!mainPath) return;
          await redoProgress(mainPath.path_id);
          setResetOpen(false);
          notify(t("Progress was reset"), { tone: "success" });
          await load();
        }}
      >
        {t("Every level of {{name}} goes back to not started, and its review plan starts over. Your saved questions and mistakes stay.", { name: mainPath?.name ?? "" })}
      </ConfirmDialog>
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
