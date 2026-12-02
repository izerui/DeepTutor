"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "@/components/common/Modal";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import type { CourseOutlineObjective, CourseOutlinePath, CourseState, ObjectiveStatus } from "@/lib/courses-api";
import {
  requestObjectiveReassessment,
  setMasteryObjectiveOverride,
  startMasteryObjective,
} from "@/lib/learning-api";
import { MASTERY_HOME, masteryTopicRoute } from "@/lib/learning-routes";
import { masterySessionRoute } from "@/lib/mastery-mode";
import { notify } from "@/lib/notifications";

const STATUS_TONE: Record<ObjectiveStatus, string> = {
  mastered: "bg-[var(--success-surface)] text-[var(--success-foreground)]",
  learning: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]",
  new: "bg-[var(--inset)] text-[var(--muted-foreground)]",
};
const STATUS_LABEL: Record<ObjectiveStatus, string> = {
  mastered: "Mastered",
  learning: "Learning",
  new: "Not started",
};
const DOT: Record<ObjectiveStatus, string> = {
  mastered: "bg-[var(--success)]",
  learning: "bg-[conic-gradient(var(--warning)_0_50%,var(--card)_50%)] border border-[var(--warning)]",
  new: "border border-[var(--inset-border)] bg-[var(--card)]",
};

function StatusTag({ objective }: { objective: CourseOutlineObjective }) {
  const { t } = useTranslation();
  if (objective.needs_reassessment)
    return <span className="rounded-full bg-destructive-soft px-2 py-0.5 text-[12px] text-destructive">{t("To reassess")}</span>;
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] ${STATUS_TONE[objective.status]}`}>
      {objective.learner_override ? t("Marked mastered") : t(STATUS_LABEL[objective.status])}
    </span>
  );
}

/** What one level can do from the outline: start it, pass it, or ask to be tested again. */
function ObjectiveDialog({
  path,
  objective,
  courseId,
  onClose,
  onChanged,
}: {
  path: CourseOutlinePath;
  objective: CourseOutlineObjective | null;
  courseId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!objective) return null;
  const run = async (work: () => Promise<unknown>, done: string, after?: () => void) => {
    setBusy(true);
    setError("");
    try {
      await work();
      notify(done, { tone: "success" });
      onClose();
      onChanged();
      after?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  const choice = (title: string, description: string, onClick: () => void, primary = false) => (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className={`w-full rounded-2xl border p-4 text-left transition-colors disabled:opacity-50 ${primary ? "border-[var(--foreground)] bg-[var(--card)]" : "border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)]"}`}
    >
      <span className="block text-[14px] font-semibold">{title}</span>
      <span className="mt-0.5 block text-[12px] text-[var(--muted-foreground)]">{description}</span>
    </button>
  );
  const mastered = objective.status === "mastered";
  return (
    <Modal isOpen onClose={onClose} title={t("Level {{n}} · {{name}}", { n: objective.ordinal, name: objective.name })} width="sm">
      <div className="space-y-2.5 p-5">
        <p className="mb-1 text-[12px] text-[var(--muted-foreground)]">
          {t("Now: {{status}}", { status: t(objective.learner_override ? "Marked mastered" : STATUS_LABEL[objective.status]) })}
        </p>
        {mastered && !objective.learner_override
          ? choice(
              t("Reassess it"),
              t("I feel I've forgotten some. Test me on it first next time."),
              () =>
                void run(
                  () => requestObjectiveReassessment(path.path_id, objective.id),
                  t("It will be tested first next time"),
                ),
            )
          : null}
        {objective.learner_override
          ? choice(
              t("Take back the pass"),
              t("Go back to being assessed on this level."),
              () => void run(() => setMasteryObjectiveOverride(path.path_id, objective.id, false), t("The pass was taken back")),
            )
          : null}
        {!mastered
          ? choice(
              t("I already know this, let me pass"),
              t("Skip the explanation and check; it is recorded as marked mastered."),
              () => void run(() => setMasteryObjectiveOverride(path.path_id, objective.id, true), t("Marked as mastered")),
            )
          : null}
        {!mastered
          ? choice(
              t("Start this level"),
              t("Open a study session that knows this subject."),
              () =>
                void run(
                  () => startMasteryObjective(path.path_id, objective.id),
                  t("Starting level {{n}}", { n: objective.ordinal }),
                  () => router.push(masterySessionRoute(path.path_id, "study", courseId)),
                ),
              true,
            )
          : null}
        {error ? <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p> : null}
      </div>
    </Modal>
  );
}

function Section({ title, summary, defaultOpen = false, children }: { title: string; summary?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group border-b border-[var(--border)] last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5">
        <span className="w-44 shrink-0 text-[14px] font-semibold">{title}</span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--muted-foreground)]">{summary}</span>
        <ChevronDown size={16} className="shrink-0 text-[var(--muted-foreground)] transition group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/**
 * The 大纲 stage: the subject's Mastery Path level map as an archive (sections
 * you open and edit) or a board by status, plus what the subject already kept.
 */
export default function SubjectOutline({
  state,
  courseId,
  onChanged,
  goalEditor,
  materials,
  conventions,
  syllabus,
  conversations,
}: {
  state: CourseState | null;
  courseId: string;
  onChanged: () => void;
  /** Opens the subject editor, where the goal (description) is written. */
  goalEditor: () => void;
  materials: ReactNode;
  conventions: ReactNode;
  syllabus: ReactNode;
  conversations: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const paths = state?.outline ?? [];
  const [pathId, setPathId] = useState("");
  const [view, setView] = useState<"archive" | "board">("archive");
  const [picked, setPicked] = useState<CourseOutlineObjective | null>(null);
  const path = paths.find((row) => row.path_id === pathId) ?? paths[0];
  const course = state?.course;
  const date = (seconds: number) => new Date(seconds * 1000).toLocaleDateString(i18n.language, { month: "long", day: "numeric" });

  if (!path)
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-dashed border-[var(--border)] px-6 py-8 text-center">
          <p className="font-serif text-[18px] font-semibold">{t("This subject has no Mastery Path yet")}</p>
          <p className="mx-auto mt-2 max-w-md text-[13px] text-[var(--muted-foreground)]">
            {t("A Mastery Path turns the subject into levels you study, review and pass. Agree the outline with the tutor, or attach one you already have under Materials.")}
          </p>
          <Link
            href={`${MASTERY_HOME}?course=${encodeURIComponent(courseId)}&create=1`}
            className="mt-4 inline-flex rounded-full bg-[var(--primary)] px-4 py-2 text-[13px] font-medium text-[var(--primary-foreground)]"
          >
            {t("New Mastery Path")}
          </Link>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5">
          <Section title={t("Materials")}>{materials}</Section>
          <Section title={t("Subject conventions")}>{conventions}</Section>
          <Section title={t("Syllabus")}>{syllabus}</Section>
          <Section title={t("Conversations")}>{conversations}</Section>
        </div>
      </div>
    );

  const objectives = path.modules.flatMap((module) => module.knowledge_points.map((kp) => ({ ...kp, module: module.name })));
  const materialCount = (state?.resources ?? []).filter((row) => ["knowledge_base", "book", "notebook", "reading_workspace"].includes(row.kind)).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={t("Outline view") as string} className={SEGMENT_TRACK_CLASS}>
          {(["archive", "board"] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)} className={segmentTabClass(view === key)}>
              {key === "archive" ? t("Archive") : t("Board")}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-[var(--muted-foreground)]">
          {view === "archive" ? t("Open any section to see or change it. The course assistant can change it too.") : t("By status. Open a card to start, pass or reassess it.")}
        </span>
        {paths.length > 1 ? (
          <select
            aria-label={t("Mastery Path") as string}
            value={path.path_id}
            onChange={(event) => setPathId(event.target.value)}
            className="ml-auto h-8 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-[13px]"
          >
            {paths.map((row) => (
              <option key={row.path_id} value={row.path_id}>
                {row.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {view === "board" ? (
        <div className="grid gap-3 md:grid-cols-3">
          {(["new", "learning", "mastered"] as const).map((status) => {
            const cards = objectives.filter((kp) => kp.status === status);
            return (
              <div key={status} className="min-h-[200px] rounded-2xl bg-[var(--inset)] p-2.5">
                <p className="flex justify-between px-1 pb-2.5 text-[13px] font-semibold">
                  {t(STATUS_LABEL[status])}
                  <span className="font-normal text-[var(--muted-foreground)]">{cards.length}</span>
                </p>
                <div className="space-y-2">
                  {cards.map((kp) => (
                    <button
                      key={kp.id}
                      type="button"
                      onClick={() => setPicked(kp)}
                      className="block w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-left hover:border-[var(--ring)]"
                    >
                      <span className="block text-[12px] text-[var(--muted-foreground)]">
                        {t("Level {{n}}", { n: kp.ordinal })} · {kp.module}
                      </span>
                      <span className="block text-[14px] font-medium">{kp.name}</span>
                      {kp.needs_reassessment ? <span className="mt-1 inline-block text-[12px] text-[var(--destructive)]">{t("To reassess")}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className="flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <TutorFace kind={faceForKey(courseId)} size={56} />
            <div className="min-w-0">
              <p className="font-serif text-[22px] font-bold leading-tight">{course?.name}</p>
              <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">{course?.description || t("No goal written yet.")}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[12px]">
                <Link href={masteryTopicRoute(path.path_id)} className="inline-flex items-center gap-1 rounded-full bg-[var(--inset)] px-2 py-0.5 hover:underline">
                  {path.name} <ExternalLink size={11} />
                </Link>
                <span className="rounded-full bg-[var(--success-surface)] px-2 py-0.5 text-[var(--success-foreground)]">
                  {t("Mastered {{mastered}}/{{total}}", path.totals)}
                </span>
                {path.due_reviews ? (
                  <span className="rounded-full bg-[var(--warning-surface)] px-2 py-0.5 text-[var(--warning-foreground)]">
                    {t("{{count}} due", { count: path.due_reviews })}
                  </span>
                ) : null}
                {path.estimated_finish_at ? (
                  <span className="rounded-full bg-[var(--inset)] px-2 py-0.5">
                    {t("Expected to finish {{date}}", { date: date(path.estimated_finish_at) })}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5">
            <Section title={t("Learning goal")} summary={course?.description || t("No goal written yet.")}>
              <p className="text-[14px] leading-relaxed">{course?.description || t("No goal written yet.")}</p>
              <button type="button" onClick={goalEditor} className="mt-2 text-[13px] text-[var(--foreground)] underline">
                {t("Edit the goal")}
              </button>
            </Section>
            <Section title={t("Materials")} summary={t("{{count}} items", { count: materialCount })}>
              {materials}
            </Section>
            <Section
              defaultOpen
              title={t("Outline")}
              summary={
                path.current
                  ? t("{{modules}} units, {{total}} levels; now on level {{n}}", {
                      modules: path.modules.length,
                      total: path.totals.total,
                      n: path.current.ordinal,
                    })
                  : t("{{modules}} units, {{total}} levels; all mastered", { modules: path.modules.length, total: path.totals.total })
              }
            >
              {path.confirmed_at ? (
                <p className="mb-3 text-[12px] text-[var(--muted-foreground)]">{t("Outline agreed on {{date}}", { date: date(path.confirmed_at) })}</p>
              ) : null}
              <div className="space-y-2.5">
                {path.modules.map((module) => (
                  <div key={module.id} className="overflow-hidden rounded-xl border border-[var(--border)]">
                    <p className="flex justify-between bg-[var(--inset)] px-3 py-2 text-[13px] font-semibold">
                      {module.name}
                      <span className="font-normal text-[var(--muted-foreground)]">
                        {module.mastered}/{module.total}
                      </span>
                    </p>
                    {module.knowledge_points.map((kp) => (
                      <button
                        key={kp.id}
                        type="button"
                        onClick={() => setPicked(kp)}
                        className={`flex w-full items-center gap-2.5 border-t border-[var(--border)] px-3 py-2 text-left text-[13px] hover:bg-[var(--secondary)] ${path.current?.kp_id === kp.id ? "bg-[var(--warning-surface)]" : "bg-[var(--card)]"}`}
                      >
                        <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[kp.status]}`} />
                        <span className="w-14 shrink-0 text-[12px] text-[var(--muted-foreground)]">{t("Level {{n}}", { n: kp.ordinal })}</span>
                        <span className="min-w-0 flex-1 truncate">{kp.name}</span>
                        <StatusTag objective={kp} />
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <Link href={masteryTopicRoute(path.path_id)} className="mt-3 inline-flex items-center gap-1 text-[13px] underline">
                {t("Edit units and levels in the Mastery Path")} <ExternalLink size={12} />
              </Link>
            </Section>
            <Section title={t("Pass standard and review plan")} summary={t("Set in the Mastery Path")}>
              <p className="text-[13px] text-[var(--muted-foreground)]">
                {t("How many answers in a row pass a level, and when passed levels come back for review, are set on the Mastery Path.")}
              </p>
              <Link href={masteryTopicRoute(path.path_id)} className="mt-2 inline-flex items-center gap-1 text-[13px] underline">
                {t("Open the Mastery Path settings")} <ExternalLink size={12} />
              </Link>
            </Section>
            <Section title={t("How you want to learn")} summary={t("Subject conventions")}>
              {conventions}
            </Section>
            <Section title={t("Syllabus")} summary={t("Your own list of units for this subject")}>
              {syllabus}
            </Section>
            <Section title={t("Conversations")} summary={t("{{count}} active conversations", { count: state?.sessions.active ?? 0 })}>
              {conversations}
            </Section>
          </div>
        </>
      )}
      <ObjectiveDialog path={path} objective={picked} courseId={courseId} onClose={() => setPicked(null)} onChanged={onChanged} />
    </div>
  );
}
