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
  Send,
  SquarePlus,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm";
import CourseAssistantPanel from "@/components/courses/CourseAssistantPanel";
import CourseConventions from "@/components/courses/CourseConventions";
import { ItemMark } from "@/components/common/Marks";
import { pageActionClass } from "@/components/layout/FeaturePage";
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
import { useSubjectTopics } from "@/components/courses/subject/useSubjectTopics";
import { EditTopicRouteDialog } from "@/components/space/learning/EditTopicRouteDialog";
import { PublishTemplateDialog } from "@/components/space/learning/PublishTemplateDialog";
import { isAuthorInstance, templateForTopic } from "@/components/space/learning/teaching";
import { fetchMasteryOverviews, redoProgress, type MasteryPathOverview } from "@/lib/learning-api";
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
import { PageTitle } from "@/components/layout/PageTitle";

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
  // Bumped whenever the subject is re-read, so the path records follow.
  const [revision, setRevision] = useState(0);
  const [editingPath, setEditingPath] = useState("");
  const [publishingPath, setPublishingPath] = useState("");
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [assistantSettledAt, setAssistantSettledAt] = useState(0);
  const search = useSearchParams();
  // ``?edit=1``: a subject card's "Edit subject" opens the edit dialog here.
  const editRequested = search?.get("edit") === "1";
  const courseLoaded = Boolean(course);
  useEffect(() => {
    if (editRequested && courseLoaded) setEditOpen(true);
  }, [editRequested, courseLoaded]);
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
      setRevision((value) => value + 1);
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
  // A subject just created with "Create and agree the outline": open the
  // conversation with what the learner said they have (prototype ln-newsub).
  const plan = search?.get("plan") ?? "";
  const openingPrompt =
    plan === "material"
      ? t("I just created this subject and I have a textbook or handouts. Help me attach them, then let's agree the outline.")
      : plan === "path"
        ? t("I just created this subject and I already have a Mastery Path. Help me attach it, then see whether the outline needs changes.")
        : plan === "nothing"
          ? t("I just created this subject and have no material yet. Ask me about my situation first, then let's agree the outline.")
          : "";
  const clearPlan = useCallback(() => {
    const params = new URLSearchParams(search?.toString() ?? "");
    params.delete("plan");
    const query = params.toString();
    router.replace(`/courses/${encodeURIComponent(courseId)}${query ? `?${query}` : ""}`, { scroll: false });
  }, [courseId, router, search]);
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
        setAssistantSettledAt(Date.now());
        setRevision((value) => value + 1);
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

  const { topics, setTopic, strategies, templates } = useSubjectTopics(state, revision);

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
      if (!(await confirmAction(t("Permanently delete this chat, its tutor threads, and the files generated in them? This cannot be undone."), t("Delete this chat")))) return;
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
        <div className="h-48 animate-pulse rounded-lg bg-[var(--card)]" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-16 text-center">
        <BookOpen className="mx-auto text-[var(--muted-foreground)]" />
        <PageTitle className="mt-4 text-xl font-semibold">
          {t("Subject not found")}
        </PageTitle>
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
  const mainTopic = mainPath ? topics[mainPath.path_id] : undefined;
  // Outline edits and publishing belong to one's own path, not a joined one.
  const ownPath = mainTopic && !isAuthorInstance(mainTopic) ? mainTopic : undefined;
  const ownTemplate = ownPath ? templateForTopic(templates.filter((item) => item.is_owner), ownPath) : undefined;
  const editingTopic = editingPath ? topics[editingPath] : undefined;
  const publishingTopic = publishingPath ? topics[publishingPath] : undefined;
  const menuItem = "flex w-full gap-2.5 rounded-sm px-2 py-1.5 text-left hover:bg-[var(--muted)]";
  const menuText = (title: string, detail: string) => (
    <span className="min-w-0">
      <span className="block">{title}</span>
      <span className="block text-[12px] text-[var(--muted-foreground)]">{detail}</span>
    </span>
  );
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
        {/* Object page (navigation-and-layout §5 C): a back link that names
            the area, the subject's title row with its one primary and "⋯" at
            the far right, and the stage tabs on their own row below. */}
        <header className="shrink-0 border-b border-[var(--border)] px-5 pt-3">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("My subjects")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
          <ItemMark id={course.id} size={40} />
          <div className="min-w-0 flex-1 basis-40">
            <div className="flex items-center gap-2">
              <PageTitle className="truncate text-[20px] font-semibold leading-tight text-[var(--foreground)]">
                {course.name}
              </PageTitle>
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
          <div className="relative flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setTodayOpen(true)}
              className={pageActionClass("primary")}
            >
              <ListChecks size={16} />
              {t("Today's list")}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              ref={menuTriggerRef}
              className="grid size-11 place-items-center rounded-sm border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              aria-label={t("Subject actions")}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={17} />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-11 z-20 w-72 rounded-lg border border-[var(--border)] bg-[var(--popover)] p-1.5 text-[13px] shadow-xl">
                {ownPath ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditingPath(ownPath.path_id);
                      }}
                      className={menuItem}
                    >
                      <Route size={14} className="mt-0.5 shrink-0" />
                      {menuText(t("Edit units"), t("Rename units and reorder levels"))}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        askAssistant(t("Add a unit to the outline of {{name}}: ", { name: ownPath.name }));
                      }}
                      className={menuItem}
                    >
                      <SquarePlus size={14} className="mt-0.5 shrink-0" />
                      {menuText(t("Add a unit"), t("Ask the course assistant to add one"))}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditingPath(ownPath.path_id);
                      }}
                      className={menuItem}
                    >
                      <Pencil size={14} className="mt-0.5 shrink-0" />
                      {menuText(t("Write a unit myself"), t("Write a unit and its levels by hand"))}
                    </button>
                  </>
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
                  className={menuItem}
                >
                  <MessageSquarePlus size={14} className="mt-0.5 shrink-0" />
                  {menuText(t("New subject chat"), t("A conversation that knows this subject's material"))}
                </Link>
                {ownPath ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setPublishingPath(ownPath.path_id);
                    }}
                    className={menuItem}
                  >
                    <Send size={14} className="mt-0.5 shrink-0" />
                    {menuText(
                      ownTemplate && ownTemplate.current_revision > 0 ? t("Publish update") : t("Publish to learners"),
                      t("List this Mastery Path in the market; you are its author"),
                    )}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditOpen(true);
                  }}
                  className={menuItem}
                >
                  <Pencil size={14} className="mt-0.5 shrink-0" />
                  {menuText(t("Edit subject"), t("Name, colour and how conversations start"))}
                </button>
                {mainPath ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setResetOpen(true);
                    }}
                    className={menuItem}
                  >
                    <RotateCcw size={14} className="mt-0.5 shrink-0" />
                    {menuText(t("Reset progress"), t("Every level goes back to not started; your answers stay"))}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void setArchived(course.status !== "archived");
                  }}
                  className={`${menuItem} items-center border-t border-[var(--border)]`}
                >
                  <Archive size={14} className="shrink-0" />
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
                  className={`${menuItem} items-center text-[var(--destructive)]`}
                >
                  <Trash2 size={14} className="shrink-0" /> {t("Delete subject")}
                </button>
              </div>
            ) : null}
          </div>
          </div>
          <div className="mt-3 -mb-px overflow-x-auto pb-2">
            <SubjectStageTabs state={state} stage={stage} onStage={setStage} />
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 xl:flex-row xl:overflow-hidden">
          <div className="flex min-h-[440px] min-w-0 flex-col xl:min-h-0 xl:w-[420px] xl:shrink-0">
            <CourseAssistantPanel
              courseName={course.name}
              ready={assistant.ready}
              onNewConversation={assistant.startNewConversation}
              prefillInputRef={prefillInputRef}
              openingPrompt={openingPrompt}
              onOpeningSent={clearPlan}
            />
          </div>

          <div
            aria-label={t("Subject overview") as string}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 md:p-5 xl:min-h-0 xl:overflow-y-auto"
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
                onSaveGoal={async (description) => {
                  const updated = await updateCourse(courseId, { description });
                  setCourse(updated);
                  setState((previous) => (previous ? { ...previous, course: { ...previous.course, description } } : previous));
                }}
                topics={topics}
                strategies={strategies}
                onTopic={setTopic}
                onAskAssistant={askAssistant}
                onEditLevels={setEditingPath}
                assistantSettledAt={assistantSettledAt}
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
            {stage === "review" ? <SubjectReview state={state} courseId={courseId} topics={topics} /> : null}
            {stage === "mistakes" ? <SubjectMistakes courseId={courseId} state={state} /> : null}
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
        courseName={course.name}
      />
      {editingTopic ? (
        <EditTopicRouteDialog
          topic={editingTopic}
          returnFocusRef={menuTriggerRef}
          onClose={() => setEditingPath("")}
          onSaved={(next) => {
            setTopic(next);
            setEditingPath("");
            void load();
          }}
        />
      ) : null}
      {publishingTopic ? (
        <PublishTemplateDialog
          topic={publishingTopic}
          template={ownTemplate}
          returnFocusRef={menuTriggerRef}
          onClose={() => {
            setPublishingPath("");
            setRevision((value) => value + 1);
          }}
          onPublished={() => {
            setPublishingPath("");
            setRevision((value) => value + 1);
          }}
        />
      ) : null}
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
