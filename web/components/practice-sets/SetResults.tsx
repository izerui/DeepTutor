"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { DownloadButton } from "@/components/common/DownloadButton";
import InlineMarkdown from "@/components/common/InlineMarkdown";
import { LearningEmptyState, LearningErrorState } from "@/components/learning/LearningShell";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { downloadSetReport, getReport, type PracticeReport } from "@/lib/practice-sets-api";
import { errorText } from "@/lib/server-message";
import { DataTable, NameCell, type Column } from "@/shared/ui/DataTable";
import { Panel, Readout } from "@/shared/ui/Panel";
import { formatDate } from "./practice-format";
import { AttemptReview, OptionBars } from "./SetReview";

type Student = PracticeReport["students"][number];
const share = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}%`);

/**
 * A practice set's results: the numbers, each learner's scores with their
 * answers to read, and the error rate per question. For its author in the
 * editor and, read only, for administrators from a learning report (spec
 * 2026-11-05 one-learner-role §2).
 */
export function SetResults({ setId, initiallyOpen = false, header }: {
  setId: string;
  initiallyOpen?: boolean;
  /** The page's own title row, given the set's name once it is known. */
  header?: (title: string | undefined, action: ReactNode) => ReactNode;
}) {
  const { t } = useTranslation();
  const [report, setReport] = useState<PracticeReport | null>(null);
  const [error, setError] = useState("");
  const [reads, setReads] = useState(0);
  const [open, setOpen] = useState(initiallyOpen);
  const [reviewing, setReviewing] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    getReport(setId)
      .then((next) => alive && (setReport(next), setError("")))
      .catch((err) => alive && setError(errorText(err, t)));
    return () => {
      alive = false;
    };
  }, [open, reads, setId, t]);

  const columns = useMemo<Column<Student>[]>(() => [
    {
      key: "name", header: t("Learner"), sort: (row) => row.username,
      cell: (row) => <NameCell title={<>{row.username}{(row.ungraded ?? 0) > 0 ? <span className="ml-2 rounded-full bg-warning-surface px-1.5 text-[12px] font-normal text-warning-foreground">{t("{{count}} not graded", { count: row.ungraded })}</span> : null}</>} />,
    },
    { key: "first", header: t("First score"), align: "right", hideBelow: "lg", sort: (row) => (row.max_score ? (row.first_score ?? 0) / row.max_score : null), cell: (row) => (row.completed ? `${row.first_score} / ${row.max_score}` : "—") },
    {
      key: "best", header: t("Best score"), align: "right", phone: "end", sort: (row) => (row.best_max_score ? (row.best_score ?? 0) / row.best_max_score : null),
      cell: (row) => row.completed ? <span className="whitespace-nowrap">{row.best_score} / {row.best_max_score}</span> : <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{t("Not submitted")}</span>,
    },
    { key: "attempts", header: t("Attempts"), align: "right", hideBelow: "xl", sort: (row) => row.attempts, cell: (row) => row.attempts || "—" },
    { key: "minutes", header: t("Minutes"), align: "right", hideBelow: "xl", sort: (row) => row.minutes ?? null, cell: (row) => row.minutes ?? "—" },
    { key: "when", header: t("Submitted"), align: "right", hideBelow: "lg", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (row) => row.submitted_at ?? 0, cell: (row) => formatDate(row.submitted_at) || "—" },
    {
      key: "review", header: <span className="sr-only">{t("Review")}</span>, align: "right", phone: "second",
      cell: (row) => row.latest_submission_id ? <button type="button" className="dt-link whitespace-nowrap text-[13px]" onClick={() => setReviewing(row.latest_submission_id ?? null)}>{t("Review answers")}</button> : null,
    },
  ], [t]);

  const students = report?.students ?? [];
  const answered = students.filter((row) => row.completed);
  const scored = answered.filter((row) => row.best_max_score);
  const average = scored.length ? scored.reduce((sum, row) => sum + (row.best_score ?? 0) / (row.best_max_score || 1), 0) / scored.length : null;
  const hardest = (report?.questions ?? []).reduce<{ index: number; rate: number } | null>((worst, question, index) =>
    question.error_rate && question.error_rate > (worst?.rate ?? 0) ? { index, rate: question.error_rate } : worst, null);
  const ungraded = students.reduce((sum, row) => sum + (row.ungraded ?? 0), 0);
  const download = open ? <DownloadButton icon className={pageActionClass("secondary")} download={() => downloadSetReport(setId)} label={t("Export CSV")} /> : null;
  const top = header ? header(report?.title, download) : (
    <div className="mb-3 flex min-h-10 items-center justify-between gap-2">
      <h3 className="text-[15px] font-semibold">{t("Results")}</h3>
      {download ?? <button type="button" className={pageActionClass("secondary")} onClick={() => setOpen(true)}>{t("View results")}</button>}
    </div>
  );
  if (!open) return <section>{top}</section>;
  return (
    <section>
      {top}
      {error ? <LearningErrorState message={error} onRetry={() => setReads((n) => n + 1)} /> : null}
      {!report ? (error ? null : <span aria-busy="true" className="dt-sk block h-40 w-full rounded-lg" />) : students.length === 0 ? (
        <LearningEmptyState title={t("Nobody has joined this practice set yet.")} description={t("Once learners join and submit, their scores show here.")} />
      ) : (
        <>
          <Readout
            className="mb-4"
            cells={[
              { key: "answered", label: t("Answered by"), value: `${answered.length} / ${students.length}`, detail: t("Of those who joined") },
              { key: "average", label: t("Average of best scores"), value: share(average), detail: t("As a share of full marks") },
              { key: "hardest", label: t("Most often wrong"), value: hardest ? t("Question {{n}}", { n: hardest.index + 1 }) : "—", text: true, detail: hardest ? t("{{percent}} wrong", { percent: share(hardest.rate) }) : t("Nothing stands out") },
              { key: "ungraded", label: t("Not graded"), value: ungraded, detail: ungraded ? t("Graded again by itself later") : t("Everything is graded") },
            ]}
          />
          <DataTable label={t("Results")} storageKey="set-results" rowTestId="set-result-row" rows={students} rowKey={(row) => row.id} columns={columns} />
          <Panel title={t("Error rate per question")} note={t("Each learner's first try")}>
            <ol className="space-y-4 text-[14px]">
              {report.questions.map((question, index) => (
                <li key={question.question_id} className="grid grid-cols-[52px_minmax(0,1fr)] gap-x-3">
                  <span className={`tabular-nums ${index === hardest?.index ? "font-semibold text-[var(--primary)]" : "text-[var(--muted-foreground)]"}`}>{share(question.error_rate)}</span>
                  <div className="min-w-0">
                    <p className="line-clamp-2">{index + 1}. <InlineMarkdown content={question.question} /></p>
                    <OptionBars question={question} />
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
          <p className="mt-3 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {t("Answers to short-answer questions and the options picked are shown only to the author and administrators.")}
          </p>
          {ungraded > 0 ? <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">{t("Answers the AI could not grade are graded again automatically when this page or the set is opened.")}</p> : null}
        </>
      )}
      {reviewing ? <AttemptReview key={reviewing} setId={setId} submissionId={reviewing} onClose={() => setReviewing(null)} /> : null}
    </section>
  );
}
