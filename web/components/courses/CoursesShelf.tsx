"use client";

import { PageHeader, pageActionClass, pageGridClass } from '@/components/layout/FeaturePage'
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { browserPath } from "@/lib/workspace-scope";
import {
  Archive,
  ArrowRight,
  BookOpen,
  CircleAlert,
  Layers,
  MessagesSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import CourseDialog, { type StartingPoint } from "@/components/courses/CourseDialog";
import { LearningCoursesLink } from "@/components/tasks/Courses";
import { createCourse, deleteCourse, getCourseState, listCourses, updateCourse, type CourseState, type StudyCourse } from "@/lib/courses-api";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { present } from "@/components/courses/CourseNextStep";
import { formatRelativeTime } from "@/lib/relative-time";
import { listAllSessions, type SessionSummary } from "@/lib/session-api";

/**
 * The course library — every subject the learner is carrying.
 *
 * Each card reports what the course actually holds rather than only its name.
 * A course with nothing attached is the one thing worth noticing from here, and
 * a shelf of identical name-only tiles hides exactly that. The counts come from
 * data this page already has (the course's own reference set, plus the session
 * list), so the shelf costs two requests no matter how many courses there are —
 * the deeper per-course state lives one click in, where it is one aggregate
 * instead of N.
 *
 * The last cell is always "new course". Keeping the only entry point inside the
 * grid lets it grow with the shelf instead of stranding an empty right-hand
 * third beside a lone toolbar button.
 */
/**
 * `section` embeds the shelf in another page (the learning overview) under an
 * h2, as the prototype's learning.html lists the subjects there.
 */
export default function CoursesShelf({ variant = "page" }: { variant?: "page" | "section" } = {}) {
  const { t, i18n } = useTranslation();
  const [courses, setCourses] = useState<StudyCourse[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // ``?create=1`` (the subject page's "New") opens the new-subject dialog.
  const search = useSearchParams();
  const [dialogOpen, setDialogOpen] = useState(() => search?.get("create") === "1");

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      listCourses({ force: true }),
      listAllSessions({ force: true }),
    ])
      .then(([nextCourses, nextSessions]) => {
        if (cancelled) return;
        setCourses(nextCourses);
        setSessions(nextSessions);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // A finished term should stop competing for attention without disappearing —
  // its material, questions and paths are all still there.
  const [active, archived] = useMemo(() => {
    const live: StudyCourse[] = [];
    const putAway: StudyCourse[] = [];
    for (const course of courses) {
      (course.status === "archived" ? putAway : live).push(course);
    }
    return [live, putAway] as const;
  }, [courses]);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const session of sessions) {
      if (
        session.preferences?.archived ||
        session.preferences?.parent_session_id
      )
        continue;
      const courseId = session.preferences?.course_id;
      if (courseId) result.set(courseId, (result.get(courseId) ?? 0) + 1);
    }
    return result;
  }, [sessions]);

  // When each course was last touched. A shelf is read to decide what to pick
  // up, and "three days ago" answers that faster than any count.
  const lastActive = useMemo(() => {
    const result = new Map<string, number>();
    for (const session of sessions) {
      const courseId = session.preferences?.course_id;
      if (!courseId) continue;
      const at = Number(session.updated_at ?? 0);
      if (at > (result.get(courseId) ?? 0)) result.set(courseId, at);
    }
    return result;
  }, [sessions]);

  const saveCourse = useCallback(
    async (input: {
      name: string;
      description: string;
      color: string;
      default_capability: string;
      default_persona: string;
      starting_point?: StartingPoint;
    }) => {
      const { starting_point: startingPoint, ...fields } = input;
      const course = await createCourse(fields);
      setCourses((previous) => [...previous, course]);
      // "Create and agree the outline with the tutor": open the subject with
      // its course assistant already asked to plan it.
      window.location.assign(
        browserPath(`/courses/${encodeURIComponent(course.id)}${startingPoint ? `?plan=${startingPoint}` : ""}`),
      );
    },
    [],
  );

  return (
    <section aria-labelledby="courses-shelf-title">
      {variant === "section" ? (
        <h2 id="courses-shelf-title" className="mb-4 font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
          {t("My subjects")}
        </h2>
      ) : (
        <>
          <PageHeader
            titleId="courses-shelf-title"
            title={t("My subjects")}
            description={t("One subject's material, paths, notes and conversations, all in one place.")}
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className={pageActionClass("primary")}>
                <Plus size={16} strokeWidth={1.8} />
                {t("New subject")}
              </button>
            }
          />
          <LearningCoursesLink />
        </>
      )}

      {loading ? (
        <div className={pageGridClass(3)}>
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--card)]"
            />
          ))}
        </div>
      ) : loadError !== null ? (
        <div
          role="alert"
          className="flex min-h-32 items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 text-[12.5px] text-[var(--muted-foreground)]"
        >
          <CircleAlert size={16} strokeWidth={1.8} aria-hidden />
          <span>
            <span className="block font-medium text-[var(--foreground)]">
              {t("Subjects could not load")}
            </span>
            <span className="mt-1 block leading-relaxed">
              {loadError || t("Subjects could not load")}
            </span>
          </span>
        </div>
      ) : (
        <div className={pageGridClass(3)}>
          {active.map((course) => (
            <SubjectCard
              key={course.id}
              course={course}
              conversations={counts.get(course.id) ?? 0}
              lastActive={lastActive.get(course.id)}
              onArchived={(archived) =>
                setCourses((current) => current.map((item) => (item.id === archived.id ? { ...item, ...archived, status: "archived" } : item)))
              }
              onDeleted={(id) => setCourses((current) => current.filter((item) => item.id !== id))}
            />
          ))}

          {/* On its own page "New subject" sits in the header; the card stays
              as the empty state, and inside "My learning" where there is no header. */}
          {(variant === "section" || courses.length === 0) && (
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="group flex min-h-32 flex-col items-start justify-center gap-2 rounded-lg border border-dashed border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_40%,transparent)] p-4 text-left transition-colors hover:border-[color-mix(in_srgb,var(--foreground)_25%,transparent)] hover:bg-[var(--card)]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]">
              {courses.length === 0 ? (
                <BookOpen size={14} strokeWidth={1.7} />
              ) : (
                <Plus size={14} strokeWidth={1.8} />
              )}
            </span>
            <span className="text-[13px] font-medium text-[var(--foreground)]">
              {courses.length === 0
                ? t("Create your first subject")
                : t("New subject")}
            </span>
            <span className="text-[12px] leading-relaxed text-[var(--muted-foreground)]">
              {courses.length === 0
                ? t(
                    "Start with a subject such as Operating Systems or Network Security.",
                  )
                : t("Attach its textbook, then let DeepTutor plan from there.")}
            </span>
          </button>
          )}
        </div>
      )}

      {archived.length > 0 ? (
        <details className="mt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[12px] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]">
            <Archive size={13} strokeWidth={1.7} />
            {t("Archived subjects")}
            <span className="text-[12px] text-[color-mix(in_srgb,var(--muted-foreground)_70%,transparent)]">
              {archived.length}
            </span>
          </summary>
          <ul className="mt-2 space-y-0.5">
            {archived.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/courses/${course.id}`}
                  className="flex items-baseline gap-2 rounded-sm px-2.5 py-1.5 transition-colors hover:bg-[color-mix(in_srgb,var(--muted)_40%,transparent)]"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 self-center rounded-full opacity-60"
                    style={{ backgroundColor: course.color }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-[var(--muted-foreground)]">
                    {course.name}
                  </span>
                  {course.archived_at > 0 ? (
                    <span className="shrink-0 text-[12px] text-[color-mix(in_srgb,var(--muted-foreground)_70%,transparent)]">
                      {formatRelativeTime(course.archived_at, i18n.language)}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <CourseDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={saveCourse}
      />
    </section>
  );
}

/** Prototype learning.html `.lg-sub`: face, goal, path progress, the next step, two ways in. */
function SubjectCard({
  course,
  conversations,
  lastActive,
  onArchived,
  onDeleted,
}: {
  course: StudyCourse;
  conversations: number;
  lastActive?: number;
  onArchived: (course: StudyCourse) => void;
  onDeleted: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  // Prototype learning.html `.lg-dots`: edit, archive or delete from the card.
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);
  const archive = async () => {
    setMenuOpen(false);
    setActionError("");
    try {
      onArchived(await updateCourse(course.id, { status: "archived" }));
    } catch (error) {
      setActionError(error instanceof Error && error.message ? error.message : t("Update failed"));
    }
  };
  const remove = async () => {
    setDeleteBusy(true);
    setActionError("");
    try {
      await deleteCourse(course.id);
      setDeleteOpen(false);
      onDeleted(course.id);
    } catch (error) {
      setActionError(error instanceof Error && error.message ? error.message : t("Delete failed"));
    } finally {
      setDeleteBusy(false);
    }
  };
  const menuItem = "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-[13px] hover:bg-[var(--muted)]";
  const [state, setState] = useState<CourseState | null>(null);
  const router = useRouter();
  // Client navigation loads the destination's chunk first; without this the
  // click feels dead for a moment.
  const [going, setGoing] = useState(false);
  useEffect(() => {
    let alive = true;
    getCourseState(course.id)
      .then((next) => alive && setState(next))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [course.id]);
  const paths = state?.mastery?.paths ?? [];
  const total = paths.reduce((sum, path) => sum + path.objectives_total, 0);
  const mastered = paths.reduce((sum, path) => sum + path.objectives_mastered, 0);
  const percent = total ? Math.round((mastered / total) * 100) : 0;
  const step = state?.next_steps?.[0];
  const shown = step ? present(step, t, course.id) : null;
  // Due reviews and open mistakes read as their count; the rest as their headline.
  const counted = step && ["practice_review", "path_review", "open_mistakes"].includes(step.kind);
  const tone =
    step?.kind === "open_mistakes"
      ? "text-destructive-text"
      : step?.kind === "practice_review" || step?.kind === "path_review"
        ? "text-warning-foreground"
        : "text-[var(--foreground)]";
  return (
    <div data-testid="subject-card"
      className="relative flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5">
      <div ref={menuRef} className="absolute right-3 top-3">
        <button type="button" aria-label={t("Subject actions")} aria-haspopup="menu" aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
          <MoreHorizontal size={18} />
        </button>
        {menuOpen && (
          <div role="menu" className="absolute right-0 top-9 z-20 w-44 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-1 shadow-[var(--shadow-raised)]">
            <Link role="menuitem" href={`/courses/${course.id}?edit=1`} className={menuItem} onClick={() => setMenuOpen(false)}>
              <Pencil size={14} aria-hidden /> {t("Edit subject")}
            </Link>
            <button type="button" role="menuitem" className={menuItem} onClick={() => void archive()}>
              <Archive size={14} aria-hidden /> {t("Archive subject")}
            </button>
            <button type="button" role="menuitem" className={`${menuItem} text-[var(--destructive)]`}
              onClick={() => { setMenuOpen(false); setActionError(""); setDeleteOpen(true); }}>
              <Trash2 size={14} aria-hidden /> {t("Delete subject")}
            </button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={deleteOpen}
        title={t("Delete subject?")}
        confirmLabel={t("Delete subject")}
        tone="danger"
        busy={deleteBusy}
        busyLabel={t("Deleting…")}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void remove()}
      >
        {t("Conversations will not be deleted. They will move to Unclassified.")}
      </ConfirmDialog>
      {actionError && <p role="alert" className="text-[12px] text-[var(--destructive)]">{actionError}</p>}
      <TutorFace kind={faceForKey(`subject:${course.id}`)} size={44} />
      <div className="min-w-0">
        <h3 className="truncate font-serif text-[18px] font-bold text-[var(--foreground)]">{course.name}</h3>
        <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
          {course.description || t("A focused home for this subject.")}
        </p>
      </div>
      {total > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-[var(--muted-foreground)]">
            <span>{t("Mastery Path {{done}} / {{total}}", { done: mastered, total })}</span>
            <span>{percent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden>
            <div className="h-full rounded-full bg-[var(--success)]" style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}
      {shown && (() => {
        const what = counted ? shown.detail : shown.headline;
        const body = (
          <>
            <span className="shrink-0 text-[var(--muted-foreground)]">{t("Recommended next")}</span>
            <span className={`min-w-0 flex-1 truncate font-semibold ${tone}`}>{what}</span>
          </>
        );
        const rowClass = "flex w-full min-w-0 items-center gap-2 rounded-sm border border-[var(--border-soft)] bg-[var(--inset)] px-3 py-2 text-left text-[13px]";
        // The recommendation is also the way in: one click lands where it points,
        // already asking the right question (same hand-off as the subject page).
        return shown.action ? (
          <button type="button" data-testid="subject-next-step" disabled={going}
            aria-label={`${t("Recommended next")}: ${what} · ${shown.action.label}`}
            onClick={() => {
              if (!shown.action || going) return;
              setGoing(true);
              if (shown.action.prompt) setPendingPrompt(shown.action.prompt, shown.action.scope);
              router.push(shown.action.href);
            }}
            className={`${rowClass} group transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-60`}>
            {body}
            <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--foreground)]">
              {going ? t("Opening") : shown.action.label}
              <ArrowRight size={13} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ) : (
          <p className={rowClass}>{body}</p>
        );
      })()}
      {course.resources.length === 0 ? (
        <p className="text-[12px] text-[color-mix(in_srgb,var(--muted-foreground)_75%,transparent)]">{t("Nothing attached yet")}</p>
      ) : (
        <div className="flex items-center gap-3 text-[12px] text-[color-mix(in_srgb,var(--muted-foreground)_75%,transparent)]">
          <span className="inline-flex items-center gap-1">
            <Layers size={11} strokeWidth={1.8} />
            {t("Materials")} {course.resources.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessagesSquare size={11} strokeWidth={1.8} />
            {t("Conversations")} {conversations}
          </span>
          {lastActive ? <span className="ml-auto">{formatRelativeTime(lastActive, i18n.language)}</span> : null}
        </div>
      )}
      <div className="mt-auto flex gap-2">
        <Link href={`/courses/${course.id}`}
          className="inline-flex h-9 min-w-0 flex-1 items-center justify-center truncate whitespace-nowrap rounded-sm bg-[var(--action)] px-3 text-[13px] font-medium text-[var(--action-foreground)] hover:opacity-90">
          {t("Start studying this subject")}
        </Link>
        <Link href={`/chat?course=${encodeURIComponent(course.id)}&capability=course_study`}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--border-hover)]">
          <MessagesSquare size={14} strokeWidth={1.8} aria-hidden />
          {t("Chat")}
        </Link>
      </div>
    </div>
  );
}
