"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { SourceBadge } from "@/components/common/SourceBadge";
import { markTaskDone, type AssignedTask } from "@/lib/tasks-api";

import { KIND_LABEL, STATE_LABEL, STATE_TONE, targetHref } from "./task-format";

/** One lesson as the learner sees it: what to do and where to do it (spec 2026-11-03 §3–§4). */
export function LearnerLessonDetail({ task, onChanged }: { task: AssignedTask; onChanged: (next: AssignedTask) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const href = targetHref(task);
  const closed = task.state === "closed";

  const run = async (action: () => Promise<AssignedTask>) => {
    setBusy(true);
    setError("");
    try {
      onChanged(await action());
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    // Prototype courses.html, right: the lesson's tags, a serif title, what to do,
    // the author's note set off by a rule, then the way in.
    <article className="space-y-4 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]" data-testid="learner-lesson-detail">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <SourceBadge provenance={task.provenance} />
          <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px]">{t(KIND_LABEL[task.kind])}</span>
          <span className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${STATE_TONE[task.state]}`}>
            {t(STATE_LABEL[task.state])}
          </span>
        </div>
        <h2 className="font-serif text-[24px] font-bold leading-snug text-[var(--foreground)]">{task.title}</h2>
      </header>
      {task.target_title && (
        <section className="space-y-1.5">
          <h3 className="text-[12px] text-[var(--muted-foreground)]">{t("What to do")}</h3>
          <p className="rounded-lg border border-[var(--border-soft)] bg-[var(--inset)] px-4 py-3 text-[14px] font-medium text-[var(--foreground)]">
            {task.target_title}
          </p>
        </section>
      )}
      {task.description && (
        <section className="space-y-1.5">
          <h3 className="text-[12px] text-[var(--muted-foreground)]">{t("Note from the author")}</h3>
          <p className="whitespace-pre-line border-l-[3px] border-[var(--border)] pl-4 text-[14px] leading-relaxed text-[var(--foreground)]">
            {task.description}
          </p>
        </section>
      )}
      {task.kind === "book" && (task.settings.chapter_titles ?? []).length > 0 && (
        <p className="text-[12.5px] text-[var(--muted-foreground)]">
          {t("Chapters: {{names}}", { names: (task.settings.chapter_titles ?? []).join(", ") })}
        </p>
      )}
      {task.kind === "mastery_path" && (task.settings.ratio ?? 1) < 1 && (
        <p className="text-[12.5px] text-[var(--muted-foreground)]">
          {t("Done when {{percent}}% of the points are mastered", { percent: Math.round((task.settings.ratio ?? 1) * 100) })}
        </p>
      )}
      {task.state === "closed" && (
        <p className="text-[12.5px] text-[var(--muted-foreground)]">
          {/* Audit fix B §5: say why, when its author archived what it asks for. */}
          {task.target_archived
            ? t("The author archived this. Your own results stay here.")
            : t("This lesson is closed. Your own results stay here.")}
        </p>
      )}
      {href && !closed && (
        <Link href={href} className="inline-flex rounded-sm bg-[var(--primary)] px-3 py-1.5 text-[13px] text-[var(--primary-foreground)]">
          {task.target_title ? t("Open “{{title}}”", { title: task.target_title }) : t("Open")}
        </Link>
      )}
      {task.kind === "note" && !closed && task.state !== "completed" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => markTaskDone(task.key))}
          className="rounded-sm bg-[var(--primary)] px-3 py-1.5 text-[13px] text-[var(--primary-foreground)] disabled:opacity-50"
        >
          {t("Mark as done")}
        </button>
      )}
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    </article>
  );
}
