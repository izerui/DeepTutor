"use client";

import { useRouter } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "@/components/common/Modal";
import type { CourseState, CourseTodayItem } from "@/lib/courses-api";
import { startMasteryObjective } from "@/lib/learning-api";
import { practiceRoute, readingCollectionRoute } from "@/lib/learning-routes";
import { masterySessionRoute } from "@/lib/mastery-mode";

export type SubjectStage = "outline" | "study" | "review" | "mistakes" | "materials";
export const SUBJECT_STAGES: SubjectStage[] = ["outline", "study", "review", "mistakes", "materials"];

const MATERIAL_KINDS = new Set(["knowledge_base", "book", "notebook", "reading_workspace"]);

/** The counts each stage tab carries (prototype: 大纲 已确认 / 学习 5/12 关 / 复习 2 到期 / 错题 3 未结 / 资料 3 份). */
export function stageCounts(state: CourseState | null) {
  const paths = state?.outline ?? [];
  const mastered = paths.reduce((sum, path) => sum + path.totals.mastered, 0);
  const total = paths.reduce((sum, path) => sum + path.totals.total, 0);
  return {
    confirmed: paths.some((path) => path.confirmed_at),
    hasPath: paths.length > 0,
    mastered,
    total,
    due: (state?.question_bank.due ?? 0) + paths.reduce((sum, path) => sum + path.due_reviews, 0),
    mistakes: state?.question_bank.wrong ?? 0,
    materials: (state?.resources ?? []).filter((row) => MATERIAL_KINDS.has(row.kind)).length,
  };
}

export function SubjectStageTabs({
  state,
  stage,
  onStage,
}: {
  state: CourseState | null;
  stage: SubjectStage;
  onStage: (stage: SubjectStage) => void;
}) {
  const { t } = useTranslation();
  const counts = stageCounts(state);
  const label: Record<SubjectStage, [string, string, string]> = {
    outline: [
      t("Outline"),
      counts.hasPath ? (counts.confirmed ? t("Confirmed") : t("To confirm")) : t("Not set"),
      counts.hasPath && counts.confirmed ? "text-[var(--success)]" : "text-[var(--muted-foreground)]",
    ],
    study: [t("Study"), t("{{mastered}}/{{total}} levels", counts), "text-[var(--muted-foreground)]"],
    review: [
      t("Review"),
      t("{{count}} due", { count: counts.due }),
      counts.due ? "text-[var(--warning-foreground)]" : "text-[var(--muted-foreground)]",
    ],
    mistakes: [
      t("Mistakes"),
      t("{{count}} open", { count: counts.mistakes }),
      counts.mistakes ? "text-[var(--destructive)]" : "text-[var(--muted-foreground)]",
    ],
    materials: [t("Materials"), t("{{count}} items", { count: counts.materials }), "text-[var(--muted-foreground)]"],
  };
  return (
    <div role="tablist" aria-label={t("Subject stages") as string} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-[var(--muted)] p-[3px]">
      {SUBJECT_STAGES.map((key) => {
        const [name, status, tone] = label[key];
        const on = stage === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onStage(key)}
            className={`flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
              on ? "bg-[var(--card)] font-semibold text-[var(--foreground)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {name}
            <span className={`text-[12px] font-normal ${tone}`}>{status}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * 今天的清单 — the same ranking the course assistant reads, with what is
 * already done, what waits for the current level, and rough minutes.
 */
export function TodayList({
  open,
  onClose,
  items,
  courseId,
  onStage,
  onAskAssistant,
  courseName = "",
}: {
  courseName?: string;
  open: boolean;
  onClose: () => void;
  items: CourseTodayItem[];
  courseId: string;
  onStage: (stage: SubjectStage) => void;
  onAskAssistant: (prompt: string) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const minutes = (item: CourseTodayItem) =>
    item.minutes ? t("about {{count}} min", { count: item.minutes }) : "";
  const rows = items.map((item) => {
    let title = "";
    let detail = "";
    let action: { label: string; run: () => void } | null = null;
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    switch (item.kind) {
      case "materials_ready":
        title = t("Materials are ready");
        break;
      case "attach_material":
        title = t("Attach a textbook or knowledge base");
        action = { label: t("Add material"), run: () => (onClose(), onStage("materials")) };
        break;
      case "practice_review":
        title = t("Review {{count}} due questions", { count: item.count ?? 0 });
        detail = minutes(item);
        action = { label: t("Go review"), run: go(practiceRoute(new URLSearchParams({ course: courseId }))) };
        break;
      case "path_review":
        title = t("Review {{count}} due levels", { count: item.count ?? 0 });
        detail = [item.objectives?.slice(0, 3).join(t("source list separator")), minutes(item)].filter(Boolean).join(" · ");
        action = item.path_id ? { label: t("Go review"), run: go(masterySessionRoute(item.path_id, "review", courseId)) } : null;
        break;
      case "open_mistakes":
        title = item.name
          ? t("Work on {{count}} open mistakes in {{name}}", { count: item.count ?? 0, name: item.name })
          : t("Work on {{count}} open mistakes", { count: item.count ?? 0 });
        detail = minutes(item);
        action = {
          label: t("Go work on them"),
          run: go(practiceRoute(new URLSearchParams({ course: courseId, tab: "mistakes" }))),
        };
        break;
      case "continue_path":
        title = item.current
          ? t("Continue level {{n}}: {{name}}", { n: item.current.ordinal, name: item.current.name })
          : t("Continue {{name}}", { name: item.name ?? "" });
        detail = item.weak_point
          ? t("Weakest: {{name}}", { name: item.weak_point })
          : t("{{mastered}}/{{total}} levels", { mastered: typeof item.done === "number" ? item.done : 0, total: item.total ?? 0 });
        action = item.path_id
          ? {
              label: t("Continue"),
              run: () => {
                const path = item.path_id as string;
                const target = masterySessionRoute(path, "study", courseId);
                onClose();
                const open = () => router.push(target);
                if (item.current) void startMasteryObjective(path, item.current.kp_id).then(open, open);
                else open();
              },
            }
          : null;
        break;
      case "next_unit":
        title = t("Next unit: {{name}}", { name: item.module_name ?? "" });
        detail = item.after ? t("Opens after you pass {{name}}", { name: item.after }) : "";
        break;
      case "syllabus_next":
        title = t("Syllabus unit: {{name}}", { name: item.unit?.title ?? "" });
        action = {
          label: t("Ask the course assistant"),
          run: () => (onClose(), onAskAssistant(t("Help me start the unit {{name}}.", { name: item.unit?.title ?? "" }))),
        };
        break;
      case "continue_reading":
        title = t("Keep reading {{name}}", { name: item.title ?? "" });
        action = item.workspace_id ? { label: t("Open"), run: go(readingCollectionRoute(item.workspace_id)) } : null;
        break;
      default:
        title = t("Plan this subject");
        action = {
          label: t("Ask the course assistant"),
          run: () => (onClose(), onAskAssistant(t("Look at what this subject has and plan what I should do first."))),
        };
    }
    return { item, title, detail, action };
  });
  return (
    <Modal isOpen={open} onClose={onClose} title={t("Today's list")} placement="right">
      <div className="p-5">
        <p className="mb-4 text-[12px] text-[var(--muted-foreground)]">
          {courseName ? `${courseName} · ` : ""}
          {t("The course assistant uses the same order.")}
        </p>
        {rows.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">{t("Nothing to do yet today.")}</p>
        ) : (
          <ol className="space-y-2">
            {rows.map(({ item, title, detail, action }, index) => (
              <li
                key={`${item.kind}-${index}`}
                className={`flex items-center gap-3 rounded-2xl border border-[var(--border)] px-4 py-3 ${item.locked ? "bg-[var(--inset)]" : "bg-[var(--card)]"}`}
                data-done={item.done === true || undefined}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] ${
                    item.done === true
                      ? "bg-[var(--success-surface)] text-[var(--success)]"
                      : item.locked
                        ? "bg-[var(--muted)] text-[var(--muted-foreground)]"
                        : "bg-[var(--inset)] text-[var(--foreground)]"
                  }`}
                >
                  {item.done === true ? <Check size={14} /> : item.locked ? <Lock size={13} /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[14px] ${item.done === true || item.locked ? "text-[var(--muted-foreground)]" : "font-medium"}`}>{title}</p>
                  {detail ? <p className="text-[12px] text-[var(--muted-foreground)]">{detail}</p> : null}
                </div>
                {action && item.done !== true && !item.locked ? (
                  <button
                    type="button"
                    onClick={action.run}
                    className="shrink-0 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[13px] hover:bg-[var(--secondary)]"
                  >
                    {action.label}
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}
