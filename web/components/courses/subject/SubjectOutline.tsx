"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, PenLine, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "@/components/common/Modal";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { PASS_STANDARDS, PassStandardControl } from "@/components/space/learning/PassStandardControl";
import { BASELINE_INTERVALS } from "@/components/space/learning/ReviewTrail";
import { isAuthorInstance } from "@/components/space/learning/teaching";
import type { CourseOutlineObjective, CourseOutlinePath, CourseState, ObjectiveStatus } from "@/lib/courses-api";
import {
  bindMasteryReviewStrategy,
  requestObjectiveReassessment,
  setMasteryObjectiveOverride,
  startMasteryObjective,
  updateMasteryReviewSettings,
  updateObjectiveTeachingStrategy,
  updatePathTeachingStrategy,
  type MasteryTopic,
  type ReviewIntervalType,
  type ReviewStrategy,
  type TeachingStrategy,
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
/** Prototype wording: 先例题后讲解 (try it first) / 先讲后测 (taught first). */
export const ORDER_LABEL: Record<TeachingStrategy, string> = {
  probe_first: "Examples first, then explain",
  teach_first: "Explain first, then check",
};
const TYPE_LABEL: Record<ReviewIntervalType, string> = {
  memory: "Memory",
  concept: "Concept",
  procedure: "Procedure",
  design: "Design",
};
const RETENTION_TARGETS = [0.8, 0.85, 0.9, 0.95];
const MATERIAL_KINDS = new Set(["knowledge_base", "book", "notebook", "reading_workspace"]);

/** The sections of the archive the course assistant can change. */
export type ArchiveSection = "goal" | "materials" | "outline" | "pass" | "order" | "review" | "conventions" | "syllabus";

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

function Section({
  title,
  summary,
  open = false,
  fresh = false,
  children,
}: {
  title: string;
  summary?: ReactNode;
  open?: boolean;
  fresh?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <details
      open={open || fresh}
      data-fresh={fresh || undefined}
      className={`group border-b border-[var(--border)] last:border-b-0 ${fresh ? "-mx-5 bg-[var(--warning-surface)] px-5" : ""}`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5">
        <span className="w-44 shrink-0 text-[14px] font-semibold">{title}</span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--muted-foreground)]">{summary}</span>
        {fresh ? (
          <span className="shrink-0 rounded-full bg-[var(--card)] px-2 py-0.5 text-[12px] text-[var(--warning-foreground)]">
            {t("Just updated")}
          </span>
        ) : null}
        <ChevronDown size={16} className="shrink-0 text-[var(--muted-foreground)] transition group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** Inline goal editor (prototype: the 学习目标 section is a textarea that saves itself). */
function GoalEditor({ value, onSave }: { value: string; onSave: (description: string) => Promise<void> }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(value), [value]);
  const dirty = draft.trim() !== value.trim();
  return (
    <div>
      <textarea
        aria-label={t("Learning goal") as string}
        value={draft}
        maxLength={300}
        rows={3}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t("e.g. Pass the exam with 130; finish the first volume before multivariable calculus.") as string}
        className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-[14px] leading-relaxed outline-none focus:border-[var(--ring)]"
      />
      {dirty ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(draft.trim());
                notify(t("Goal saved"), { tone: "success" });
              } catch (err) {
                notify(err instanceof Error ? err.message : String(err), { tone: "error" });
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[13px] text-[var(--primary-foreground)] disabled:opacity-50"
          >
            {t("Save goal")}
          </button>
          <button type="button" onClick={() => setDraft(value)} className="rounded-full px-3 py-1.5 text-[13px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            {t("Cancel")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function OrderToggle({
  value,
  disabled,
  onChange,
  label,
}: {
  value: TeachingStrategy;
  disabled?: boolean;
  onChange: (value: TeachingStrategy) => void;
  label: string;
}) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-[var(--border)] bg-[var(--card)] p-0.5">
      {(["probe_first", "teach_first"] as const).map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          disabled={disabled}
          onClick={() => value !== key && onChange(key)}
          className={`h-7 rounded-full px-3 text-[12px] transition disabled:opacity-60 ${
            value === key ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          {t(ORDER_LABEL[key])}
        </button>
      ))}
    </div>
  );
}

/** 学习方式: the path's order for untouched levels, and levels that have their own. */
function TeachingOrder({
  path,
  topic,
  onTopic,
}: {
  path: CourseOutlinePath;
  topic: MasteryTopic;
  onTopic: (topic: MasteryTopic) => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState("");
  const base: TeachingStrategy = topic.learner_profile?.teaching_strategy ?? "probe_first";
  const own = topic.learner_profile?.objective_strategies ?? {};
  const levels = path.modules.flatMap((module) => module.knowledge_points);
  const overridden = levels.filter((kp) => own[kp.id]);
  const save = async (work: () => Promise<MasteryTopic>) => {
    setBusy(true);
    try {
      onTopic(await work());
      notify(t("Saved"), { tone: "success" });
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  const open = levels.filter((kp) => kp.status !== "mastered" && !own[kp.id]);
  return (
    <div className="space-y-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium">{t("Every level")}</span>
        <OrderToggle
          label={t("Every level") as string}
          value={base}
          disabled={busy}
          onChange={(value) => void save(() => updatePathTeachingStrategy(path.path_id, value))}
        />
      </div>
      <p className="text-[12px] text-[var(--muted-foreground)]">
        {t("Examples first: you try a few questions first and get the explanation when you are stuck. Explain first: the tutor explains, then checks.")}
      </p>
      {overridden.length ? (
        <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
          {overridden.map((kp) => (
            <li key={kp.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span className="w-14 shrink-0 text-[12px] text-[var(--muted-foreground)]">{t("Level {{n}}", { n: kp.ordinal })}</span>
              <span className="min-w-0 flex-1 truncate">{kp.name}</span>
              <OrderToggle
                label={kp.name}
                value={own[kp.id]}
                disabled={busy}
                onChange={(value) => void save(() => updateObjectiveTeachingStrategy(path.path_id, kp.id, value))}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void save(() => updateObjectiveTeachingStrategy(path.path_id, kp.id, null))}
                className="text-[12px] text-[var(--muted-foreground)] underline hover:text-[var(--foreground)]"
              >
                {t("Use the path's order")}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {open.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t("Give one level its own order") as string}
            value={pick}
            onChange={(event) => setPick(event.target.value)}
            className="h-8 max-w-64 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-[13px]"
          >
            <option value="">{t("Give one level its own order")}</option>
            {open.map((kp) => (
              <option key={kp.id} value={kp.id}>
                {t("Level {{n}} · {{name}}", { n: kp.ordinal, name: kp.name })}
              </option>
            ))}
          </select>
          {pick ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                const target = pick;
                setPick("");
                void save(() =>
                  updateObjectiveTeachingStrategy(path.path_id, target, base === "probe_first" ? "teach_first" : "probe_first"),
                );
              }}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-[12px] hover:bg-[var(--secondary)]"
            >
              {t("Switch it to {{order}}", { order: t(ORDER_LABEL[base === "probe_first" ? "teach_first" : "probe_first"]) })}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function typesOf(topic: MasteryTopic): ReviewIntervalType[] {
  const seen = new Set<string>();
  for (const unit of topic.map.modules) for (const kp of unit.knowledge_points) seen.add(kp.type);
  return (Object.keys(TYPE_LABEL) as ReviewIntervalType[]).filter((type) => seen.has(type));
}

/** 复习计划: the rounds each kind of level comes back on, and the recall target. */
function ReviewPlan({
  topic,
  strategies,
  onTopic,
  locked,
}: {
  topic: MasteryTopic;
  strategies: ReviewStrategy[];
  onTopic: (topic: MasteryTopic) => void;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const strategy = topic.review_settings?.strategy ?? null;
  const intervals = (type: ReviewIntervalType) => strategy?.intervals[type] ?? BASELINE_INTERVALS[type];
  const retention = topic.review_settings?.desired_retention ?? 0.9;
  const targets = RETENTION_TARGETS.includes(retention) ? RETENTION_TARGETS : [...RETENTION_TARGETS, retention].sort();
  const save = async (work: () => Promise<MasteryTopic>) => {
    setBusy(true);
    try {
      onTopic(await work());
      notify(t("Saved"), { tone: "success" });
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-[13px]">
      <p className="text-[var(--muted-foreground)]">
        {t("A passed level comes back on these days. Answer it wrong and it goes back to learning. Due reviews show on the home page and in Practice.")}
      </p>
      <ul className="space-y-1">
        {(typesOf(topic).length ? typesOf(topic) : (["memory"] as ReviewIntervalType[])).map((type) => (
          <li key={type} className="flex gap-3">
            <span className="w-20 shrink-0 text-[var(--muted-foreground)]">{t(TYPE_LABEL[type])}</span>
            <span>{t("after {{days}} days", { days: intervals(type).filter((day) => day > 0).join(t("source list separator")) })}</span>
          </li>
        ))}
      </ul>
      {!locked ? (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
            {t("Strategy")}
            <select
              value={strategy?.template_id ?? ""}
              disabled={busy}
              onChange={(event) => void save(() => bindMasteryReviewStrategy(topic.path_id, event.target.value))}
              className="h-8 max-w-48 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-[13px] text-[var(--foreground)]"
            >
              <option value="">{t("Default")}</option>
              {strategies.map((item) => (
                <option key={item.template_id} value={item.template_id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
            {t("Recall target")}
            <select
              value={retention}
              disabled={busy}
              onChange={(event) => void save(() => updateMasteryReviewSettings(topic.path_id, Number(event.target.value)))}
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-[13px] tabular-nums text-[var(--foreground)]"
            >
              {targets.map((value) => (
                <option key={value} value={value}>
                  {Math.round(value * 1000) / 10}%
                </option>
              ))}
            </select>
          </label>
          <span className="text-[12px] text-[var(--muted-foreground)]">{t("Higher targets schedule reviews sooner.")}</span>
        </div>
      ) : null}
      <Link href={masteryTopicRoute(topic.path_id)} className="inline-flex items-center gap-1 text-[12px] underline">
        {t("Write your own review rounds in the Mastery Path")} <ExternalLink size={12} />
      </Link>
    </div>
  );
}

/** A stable reading of each section, to tell which ones the course assistant just changed. */
function sectionSignatures(state: CourseState | null, path: CourseOutlinePath | undefined, topic: MasteryTopic | undefined) {
  const course = state?.course;
  return {
    goal: course?.description ?? "",
    materials: (state?.resources ?? []).map((row) => row.id).sort().join(","),
    outline: JSON.stringify(path?.modules.map((module) => [module.name, module.knowledge_points.map((kp) => kp.name)]) ?? []),
    pass: topic?.pass_standard ?? "",
    order: JSON.stringify([topic?.learner_profile?.teaching_strategy, topic?.learner_profile?.objective_strategies ?? {}]),
    review: JSON.stringify([topic?.review_settings?.strategy?.template_id, topic?.review_settings?.desired_retention]),
    conventions: `${course?.instructions ?? ""}|${course?.agent_notes ?? ""}`,
    syllabus: JSON.stringify(state?.syllabus ?? null),
  } satisfies Record<ArchiveSection, string>;
}

/**
 * The 大纲 stage: the subject's Mastery Path level map as an archive (sections
 * you open and edit in place) or a board by status, plus what the subject
 * already kept. Sections the course assistant changes light up 「刚更新」.
 */
export default function SubjectOutline({
  state,
  courseId,
  onChanged,
  onSaveGoal,
  topics,
  strategies,
  onTopic,
  onAskAssistant,
  onEditLevels,
  assistantSettledAt,
  materials,
  conventions,
  syllabus,
  conversations,
}: {
  state: CourseState | null;
  courseId: string;
  onChanged: () => void;
  onSaveGoal: (description: string) => Promise<void>;
  topics: Record<string, MasteryTopic>;
  strategies: ReviewStrategy[];
  onTopic: (topic: MasteryTopic) => void;
  onAskAssistant: (prompt: string) => void;
  /** Opens the unit-and-level editor for one path. */
  onEditLevels: (pathId: string) => void;
  /** When the last course-assistant turn settled; changes after it are the assistant's. */
  assistantSettledAt: number;
  materials: ReactNode;
  conventions: ReactNode;
  syllabus: ReactNode;
  conversations: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const paths = useMemo(() => state?.outline ?? [], [state?.outline]);
  const [pathId, setPathId] = useState("");
  const [view, setView] = useState<"archive" | "board">("archive");
  const [picked, setPicked] = useState<CourseOutlineObjective | null>(null);
  const path = paths.find((row) => row.path_id === pathId) ?? paths[0];
  const topic = path ? topics[path.path_id] : undefined;
  const course = state?.course;
  const date = (seconds: number) => new Date(seconds * 1000).toLocaleDateString(i18n.language, { month: "long", day: "numeric" });

  // 「刚更新」: compare each section with how it read before the assistant's turn.
  const signatures = sectionSignatures(state, path, topic);
  const signatureKey = JSON.stringify(signatures);
  const previous = useRef<{ settledAt: number; values: Record<ArchiveSection, string> } | null>(null);
  const [fresh, setFresh] = useState<Set<ArchiveSection>>(new Set());
  useEffect(() => {
    const values = JSON.parse(signatureKey) as Record<ArchiveSection, string>;
    const before = previous.current;
    previous.current = { settledAt: assistantSettledAt, values };
    if (!before || !assistantSettledAt) return;
    // A new turn starts a new round of marks.
    const marks = before.settledAt === assistantSettledAt ? new Set(fresh) : new Set<ArchiveSection>();
    // Only changes shortly after the assistant's turn are its own; later ones are the learner's.
    if (Date.now() - assistantSettledAt < 20_000) {
      for (const key of Object.keys(values) as ArchiveSection[]) {
        if (before.values[key] !== values[key] && before.values[key] !== "") marks.add(key);
      }
    }
    setFresh(marks);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per reading, not per mark
  }, [signatureKey, assistantSettledAt]);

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
          <Section title={t("Learning goal")} summary={course?.description || t("No goal written yet.")} fresh={fresh.has("goal")}>
            <GoalEditor value={course?.description ?? ""} onSave={onSaveGoal} />
          </Section>
          <Section title={t("Materials")} fresh={fresh.has("materials")}>{materials}</Section>
          <Section title={t("Subject conventions")} fresh={fresh.has("conventions")}>{conventions}</Section>
          <Section title={t("Syllabus")} fresh={fresh.has("syllabus")}>{syllabus}</Section>
          <Section title={t("Conversations")}>{conversations}</Section>
        </div>
      </div>
    );

  const locked = topic ? isAuthorInstance(topic) : false;
  const objectives = path.modules.flatMap((module) => module.knowledge_points.map((kp) => ({ ...kp, module: module.name })));
  const materialRows = (state?.resources ?? []).filter((row) => MATERIAL_KINDS.has(row.kind));
  const standard = PASS_STANDARDS.find((item) => item.value === (topic?.pass_standard ?? "strict")) ?? PASS_STANDARDS[2];
  const base: TeachingStrategy = topic?.learner_profile?.teaching_strategy ?? "probe_first";
  const own = topic?.learner_profile?.objective_strategies ?? {};
  const ownLevels = objectives.filter((kp) => own[kp.id]);
  const orderSummary = ownLevels.length
    ? [
        ...ownLevels.slice(0, 2).map((kp) => t("Level {{n}}: {{order}}", { n: kp.ordinal, order: t(ORDER_LABEL[own[kp.id]]) })),
        t("other levels: {{order}}", { order: t(ORDER_LABEL[base]) }),
      ].join(t("clause separator"))
    : t("Every level: {{order}}", { order: t(ORDER_LABEL[base]) });
  const reviewTypes = topic ? typesOf(topic) : [];
  const firstType = reviewTypes[0] ?? "memory";
  const reviewDays = (topic?.review_settings?.strategy?.intervals[firstType] ?? BASELINE_INTERVALS[firstType]).filter((day) => day > 0);
  const askUnit = () =>
    onAskAssistant(t("Add a unit to the outline of {{name}}: ", { name: path.name }));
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
            <Section title={t("Learning goal")} summary={course?.description || t("No goal written yet.")} fresh={fresh.has("goal")}>
              <GoalEditor value={course?.description ?? ""} onSave={onSaveGoal} />
            </Section>
            <Section
              title={t("Materials")}
              fresh={fresh.has("materials")}
              summary={
                materialRows.length
                  ? t("{{count}} items: {{names}}", {
                      count: materialRows.length,
                      names: materialRows.map((row) => row.label).join(t("source list separator")),
                    })
                  : t("No material attached yet")
              }
            >
              {materials}
            </Section>
            <Section
              open
              fresh={fresh.has("outline")}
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
              {locked ? (
                <p className="mt-3 text-[12px] text-[var(--muted-foreground)]">{t("Its author keeps the units and levels of a joined path.")}</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={askUnit}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-[13px] hover:bg-[var(--secondary)]"
                  >
                    <Plus size={14} />
                    {t("Add a unit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditLevels(path.path_id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-[13px] hover:bg-[var(--secondary)]"
                  >
                    <PenLine size={14} />
                    {t("Write it myself")}
                  </button>
                </div>
              )}
            </Section>
            <Section
              title={t("Pass standard")}
              fresh={fresh.has("pass")}
              summary={`${t(standard.label)} · ${t(standard.hint)}`}
            >
              {topic ? (
                <>
                  <PassStandardControl topic={topic} locked={locked} onSaved={onTopic} />
                  <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
                    {t("One right answer is not a pass. Explanation levels pass when the tutor judges your own words right. You can also choose “I already know this, let me pass” on a level.")}
                  </p>
                </>
              ) : (
                <div aria-busy="true" className="h-16 animate-pulse rounded-xl bg-[var(--inset)]" />
              )}
            </Section>
            <Section title={t("How you want to learn")} fresh={fresh.has("order")} summary={orderSummary}>
              {topic ? (
                <TeachingOrder path={path} topic={topic} onTopic={onTopic} />
              ) : (
                <div aria-busy="true" className="h-16 animate-pulse rounded-xl bg-[var(--inset)]" />
              )}
            </Section>
            <Section
              title={t("Review plan")}
              fresh={fresh.has("review")}
              summary={t("After a pass, reviews follow the forgetting curve: {{days}} days", {
                days: reviewDays.join(t("source list separator")),
              })}
            >
              {topic ? (
                <ReviewPlan topic={topic} strategies={strategies} onTopic={onTopic} locked={locked} />
              ) : (
                <div aria-busy="true" className="h-16 animate-pulse rounded-xl bg-[var(--inset)]" />
              )}
            </Section>
            <Section title={t("Subject conventions")} fresh={fresh.has("conventions")} summary={course?.instructions || t("Nothing agreed yet")}>
              {conventions}
            </Section>
            <Section title={t("Syllabus")} fresh={fresh.has("syllabus")} summary={t("Your own list of units for this subject")}>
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
