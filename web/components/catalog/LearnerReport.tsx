"use client";

import { ArrowLeft, ChartColumn, ChevronRight, Lock, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { DownloadButton } from "@/components/common/DownloadButton";
import InlineMarkdown from "@/components/common/InlineMarkdown";
import { ItemMark } from "@/components/common/Marks";
import { PAGE_TITLE_CLASS, PageContainer, PageHeader, pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage } from "@/components/layout/ListPage";
import { LearningEmptyState, LearningErrorState } from "@/components/learning/LearningShell";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { formatRelativeTime } from "@/lib/relative-time";
import {
  getLearnerDetail,
  getLearnerReport,
  getReportPoints,
  downloadReport,
  listMyListings,
  REPORT_KINDS,
  type CatalogEntry,
  type LearnerDetail,
  type LearnerReport as Report,
  type LearnerRow,
  type ReportKind,
  type ReportPoints,
} from "@/lib/catalog-api";
import { DataTable, NameCell, ProgressCell, type Column } from "@/shared/ui/DataTable";
import { FilterBar, matches } from "@/shared/ui/FilterBar";
import { DetailHead, DetailSection, ListDetail } from "@/shared/ui/ListDetail";
import { Panel, Readout } from "@/shared/ui/Panel";
import { StackChart, type StackRow } from "@/shared/ui/StackChart";

import { catalogError, itemHref, kindLabel, STATUS_TONE, statusLabel } from "./catalog-format";
import { PageTitle } from "@/components/layout/PageTitle";
import { useAddressState } from "@/shared/ui/address-state";

/**
 * A practice set opened from a report; from a course's report it carries the
 * course (follow-ups §3).
 */
export const practiceSetHref = (setId: string, kind: ReportKind, itemId: string) =>
  `/practice-sets?set=${encodeURIComponent(setId)}${kind === "course" ? `&course=${encodeURIComponent(itemId)}` : ""}`;

/** A course's practice set results, read only, for an administrator (spec 2026-11-05 one-learner-role §2). */
export const setResultsHref = (setId: string, courseId: string) =>
  `/practice-sets/results?set=${encodeURIComponent(setId)}&course=${encodeURIComponent(courseId)}`;

/** Mastered of total over the paths of this item. */
function mastered(row: Pick<LearnerRow, "paths">): { mastered: number; total: number } {
  return row.paths.reduce(
    (acc, path) => ({ mastered: acc.mastered + path.kp_mastered, total: acc.total + path.kp_total }),
    { mastered: 0, total: 0 },
  );
}

/** The best score over the practice sets of this course, as score of maximum. */
function practiceScore(row: Pick<LearnerRow, "practice_sets">): { score: number; max: number } | null {
  if (!row.practice_sets.length) return null;
  return row.practice_sets.reduce(
    (acc, set) => ({ score: acc.score + (set.best_score ?? 0), max: acc.max + (set.best_max_score ?? 0) }),
    { score: 0, max: 0 },
  );
}

/**
 * The learning report of a course or a Mastery Path (platform batch 3 §1):
 * ``/reports?kind=&id=``, for its author and, read-only, for administrators
 * (spec 2026-11-05). Numbers only.
 */
export default function LearnerReportPage() {
  const params = useSearchParams();
  const kind = params?.get("kind") ?? "";
  const id = params?.get("id") ?? "";
  if (!kind && !id) return <ReportIndex />;
  if (!REPORT_KINDS.includes(kind as ReportKind) || !id) return <ReportNotFound />;
  return <LearnerReportView key={`${kind}:${id}`} kind={kind as ReportKind} itemId={id} />;
}

function ReportNotFound() {
  const { t } = useTranslation();
  return <PageContainer><p className="text-[13px] text-[var(--muted-foreground)]">{t("Not found.")}</p></PageContainer>;
}

const reportHref = (entry: Pick<CatalogEntry, "kind" | "id">) =>
  `/reports?kind=${encodeURIComponent(entry.kind)}&id=${encodeURIComponent(entry.id)}`;

/** The courses and Mastery Paths one listed: only these can have learners. */
function useReported(on: boolean) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<CatalogEntry[] | null>(null);
  const [error, setError] = useState("");
  const [reads, setReads] = useState(0);
  useEffect(() => {
    if (!on) return;
    let alive = true;
    Promise.resolve(listMyListings())
      .then((next) => alive && (setRows((next ?? []).filter((entry) => REPORT_KINDS.includes(entry.kind as ReportKind))), setError("")))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [on, reads, t]);
  return { rows, error, retry: useCallback(() => setReads((n) => n + 1), []) };
}

/**
 * ``/reports`` on its own: the author's courses and Mastery Paths, one row
 * each, leading to that item's report.
 */
export function ReportIndex() {
  const { t } = useTranslation();
  const router = useRouter();
  const { rows, error, retry } = useReported(true);
  const columns = useMemo<Column<CatalogEntry>[]>(() => [
    {
      key: "title", header: t("Name"), sort: (entry) => entry.title,
      cell: (entry) => (
        <Link href={reportHref(entry)} data-testid="report-index-link" className="group flex min-w-0">
          <NameCell icon={<ItemMark id={`${entry.kind}:${entry.id}`} size={32} />} title={<span className="group-hover:text-[var(--primary)]">{entry.title}</span>} detail={kindLabel(entry.kind, t)} />
        </Link>
      ),
    },
    { key: "status", header: t("Status"), hideBelow: "lg", sort: (entry) => entry.status, cell: (entry) => <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS_TONE[entry.status] ?? ""}`}>{statusLabel(entry.status, t)}</span> },
    { key: "learners", header: t("Learners"), align: "right", phone: "end", sort: (entry) => entry.learners ?? 0, cell: (entry) => entry.learners ?? 0 },
    { key: "recent", header: t("New in 7 days"), align: "right", hideBelow: "lg", sort: (entry) => entry.recent_learners ?? 0, cell: (entry) => (entry.recent_learners ? `+${entry.recent_learners}` : "—") },
    { key: "open", header: <span className="sr-only">{t("View report")}</span>, align: "right", hideBelow: "lg", cell: () => <ChevronRight size={16} aria-hidden="true" className="ml-auto text-[var(--muted-foreground)]" /> },
  ], [t]);
  return (
    <div data-testid="report-index" className="contents">
      <ListPage
        title={t("Learning reports")}
        label={t("Learning reports")}
        storageKey="reports"
        rowTestId="report-index-row"
        loading={rows === null && !error}
        error={error}
        onRetry={retry}
        rows={rows ?? []}
        rowKey={(entry) => `${entry.kind}:${entry.id}`}
        columns={columns}
        search={{ placeholder: t("Search what you made"), text: (entry) => [entry.title] }}
        onChoose={(entry) => router.push(reportHref(entry))}
        note={t("Read-only: their own study, chats and notes stay theirs.")}
        empty={{
          icon: <ChartColumn size={20} strokeWidth={1.8} aria-hidden />,
          title: t("Nothing to report on yet"),
          description: t("List a course or Mastery Path you made in the learning market. Once people join, their progress shows here."),
          action: <Link href="/mine" className={pageActionClass("secondary")}>{t("Go to my courses")}</Link>,
        }}
      />
    </div>
  );
}

type Range = "7" | "30" | "all";
const daysOf = (range: Range) => (range === "all" ? null : Number(range));

/**
 * One item's report (prototype mine.html, "Learning reports"): the numbers,
 * who came each day, how far the lessons and points are, what most got wrong,
 * and the people — one of them beside the page once chosen. All of it is read
 * only, and only about this item.
 */
export function LearnerReportView({ kind, itemId }: { kind: ReportKind; itemId: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n?.language ?? "en";
  const router = useRouter();
  const { isAdmin } = useAuthStatus();
  const [loaded, setLoaded] = useState<{ range: Range; report: Report; at: number } | null>(null);
  const [error, setError] = useState("");
  const [reads, setReads] = useState(0);
  const [address, setAddress] = useAddressState(["range"]);
  const range: Range = address.range === "30" || address.range === "all" ? address.range : "7";
  const setRange = (next: Range) => setAddress({ range: next === "7" ? "" : next });
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const others = useReported(!isAdmin).rows;
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    let alive = true;
    getLearnerReport(kind, itemId, daysOf(range))
      .then((report) => {
        if (!alive) return;
        setLoaded({ range, report, at: Date.now() });
        setError("");
      })
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [kind, itemId, range, reads, t]);

  const report = loaded?.report;
  const isCourse = kind === "course";
  const visits = useMemo<StackRow[]>(() => {
    const short = new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric" });
    const full = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", weekday: "long" });
    return (loaded?.report.visits ?? []).map((day, index, all) => {
      const at = new Date((loaded?.at ?? 0) - (all.length - 1 - index) * 86_400_000);
      const now = index === all.length - 1;
      return { key: String(index), label: now ? t("Today") : short.format(at), full: full.format(at), now, values: { returning: day.returning, new: day.new } };
    });
  }, [loaded, locale, t]);
  const columns = useMemo<Column<LearnerRow>[]>(() => {
    const ago = (seconds: number | null | undefined) => (seconds ? formatRelativeTime(seconds, locale) : t("Not studied yet"));
    return [
      { key: "name", header: t("Learner"), sort: (row) => row.username, cell: (row) => <NameCell title={row.username} /> },
      ...(isCourse ? [{
        key: "lessons", header: t("Lessons done"), hideBelow: "lg" as const, sort: (row: LearnerRow) => (row.tasks?.total ? row.tasks.done / row.tasks.total : null),
        cell: (row: LearnerRow) => <ProgressCell value={row.tasks?.total ? row.tasks.done / row.tasks.total : null} label={row.tasks ? `${row.tasks.done} / ${row.tasks.total}` : undefined} />,
      }] : []),
      {
        key: "points", header: t("Mastered points"), hideBelow: "lg", sort: (row) => { const points = mastered(row); return points.total ? points.mastered / points.total : null; },
        cell: (row) => { const points = mastered(row); return <ProgressCell value={points.total ? points.mastered / points.total : null} label={`${points.mastered} / ${points.total}`} />; },
      },
      ...(isCourse ? [{
        key: "score", header: t("Practice: best score"), align: "right" as const, hideBelow: "xl" as const, sort: (row: LearnerRow) => { const score = practiceScore(row); return score?.max ? score.score / score.max : null; },
        cell: (row: LearnerRow) => { const score = practiceScore(row); return score ? `${score.score} / ${score.max}` : "—"; },
      }] : []),
      { key: "answers", header: t("Answers in period"), align: "right", hideBelow: "xl", sort: (row) => row.overall.period_answers ?? 0, cell: (row) => row.overall.period_answers ?? 0 },
      { key: "last", header: t("Last studied"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (row) => row.overall.last_activity ?? 0, cell: (row) => ago(row.overall.last_activity) },
    ];
  }, [isCourse, locale, t]);

  // An administrator reads someone else's report from the market, outside "What I made".
  const back = isAdmin ? (
    <Link href={itemHref(kind, itemId)} className="mb-2 inline-flex items-center gap-1.5 text-[13px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
      <ArrowLeft size={14} aria-hidden />
      {t("Learning market")}
    </Link>
  ) : null;
  const again = () => setReads((n) => n + 1);
  if (error && !report) return <PageContainer>{back ?? <PageHeader title={t("Learning reports")} />}<LearningErrorState message={error} onRetry={again} /></PageContainer>;

  const learners = report?.learners ?? [];
  const tally = learners.flatMap((row) => row.paths).reduce(
    (sum, path) => ({ right: sum.right + path.attempts.correct, all: sum.all + path.attempts.correct + path.attempts.partial + path.attempts.incorrect }), { right: 0, all: 0 });
  const best = learners.map(practiceScore).reduce<{ score: number; max: number }>((sum, score) => ({ score: sum.score + (score?.score ?? 0), max: sum.max + (score?.max ?? 0) }), { score: 0, max: 0 });
  const answers = learners.reduce((sum, row) => sum + (row.overall.period_answers ?? 0), 0);
  const name = report?.title ?? <span className="dt-sk inline-block h-6 w-48 align-middle" />;
  const choice = others && others.length > 1 && others.some((entry) => entry.kind === kind && entry.id === itemId) ? others : null;
  const finished = learners.filter((row) => {
    const points = mastered(row);
    return isCourse ? row.tasks != null && row.tasks.total > 0 && row.tasks.done >= row.tasks.total : points.total > 0 && points.mastered >= points.total;
  }).length;
  const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "—");
  const shown = learners.filter((row) => matches(query, row.username));
  const person = learners.find((row) => row.id === selected);
  const setTitles = new Map(learners.flatMap((row) => row.practice_sets.map((set) => [set.set_id, set.title] as const)));
  const setHref = (setId: string) => (isAdmin ? setResultsHref(setId, itemId) : practiceSetHref(setId, kind, itemId));
  const steepest = (report?.lessons ?? []).reduce<{ at: number; drop: number }>((worst, lesson, index, all) => {
    const drop = (index ? all[index - 1].done : learners.length) - lesson.done;
    return drop > worst.drop ? { at: index, drop } : worst;
  }, { at: -1, drop: 0 });

  return (
    <ListDetail open={Boolean(person)} onClose={close} closable closeLabel={t("Close") as string} detailLabel={t("Learner") as string}
      detail={person ? <LearnerDetailView key={person.id} kind={kind} itemId={itemId} row={person} /> : null}>
      <PageContainer data-testid="learner-report">
        {back ?? <PageHeader title={t("Learning reports")} />}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {isAdmin ? <PageTitle className={`${PAGE_TITLE_CLASS} w-full`}>{name}</PageTitle> : <h2 className={choice ? "sr-only" : "mr-2 text-[17px] font-semibold"}>{name}</h2>}
          {choice ? (
            <select aria-label={t("Whose report to read")} value={`${kind}:${itemId}`} className="dt-filter h-9 max-w-[280px] rounded-sm border bg-[var(--card)] px-3 text-[14px] font-medium"
              onChange={(event) => { const entry = choice.find((item) => `${item.kind}:${item.id}` === event.target.value); if (entry) router.push(reportHref(entry)); }}>
              {choice.map((entry) => <option key={`${entry.kind}:${entry.id}`} value={`${entry.kind}:${entry.id}`}>{entry.title}</option>)}
            </select>
          ) : null}
          <SegmentedTabs ariaLabel={t("Period")} value={range} onChange={setRange}
            items={[{ key: "7", label: t("Last 7 days") }, { key: "30", label: t("Last 30 days") }, { key: "all", label: t("All time") }]} />
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {isCourse && !isAdmin ? <Link href={`/mine?edit=${encodeURIComponent(itemId)}`} className={pageActionClass("secondary")}>{t("Course editing")}</Link> : null}
            <DownloadButton icon className={pageActionClass("secondary")} download={() => downloadReport(kind, itemId, daysOf(range))} label={t("Export CSV")} />
          </span>
        </div>
        {error ? <LearningErrorState message={error} onRetry={again} /> : null}
        <p className="mb-4 flex items-start gap-2 rounded-sm bg-[var(--muted)] px-4 py-2.5 text-[13px] text-[var(--ink-secondary)]">
          <Lock size={14} strokeWidth={1.8} aria-hidden="true" className="mt-[3px] shrink-0" />
          {isCourse ? t("Read-only. You see how people do in this course; their own study, chats and notes stay theirs.") : t("Read-only. You see how people do on this path; their own study, chats and notes stay theirs.")}
        </p>
        <Readout
          className="mb-4"
          loading={!report}
          cells={[
            { key: "joined", label: t("People who joined"), value: learners.length, detail: range === "all" ? t("Since it went into the market") : t("{{count}} new in this period", { count: report?.joined_in_period ?? 0 }) },
            { key: "finished", label: t("Finished it"), value: percent(finished, learners.length), detail: t("{{count}} people", { count: finished }) },
            // Without a path to answer on, the practice sets are what there is to go by.
            { key: "right", label: tally.all || !best.max ? t("Answers right") : t("Practice: best score"), value: tally.all || !best.max ? percent(tally.right, tally.all) : percent(best.score, best.max), detail: t("{{count}} answers in this period", { count: answers }) },
            steepest.at >= 0
              ? { key: "stuck", label: t("Most stop at"), value: report!.lessons[steepest.at].title, text: true, detail: t("{{count}} did not go on", { count: steepest.drop }) }
              : { key: "active", label: t("Studied in this period"), value: learners.filter((row) => (row.overall.period_answers ?? 0) + (row.overall.period_tasks_done ?? 0) > 0).length, detail: t("Answered or finished something") },
          ]}
        />
        {!report ? <span className="dt-sk block h-[260px] w-full rounded-lg" /> : learners.length === 0 ? (
          <LearningEmptyState icon={<UsersRound size={20} strokeWidth={1.8} aria-hidden />} title={t("Nobody has joined it yet.")} description={t("Once people join from the learning market, how far they are shows here.")} />
        ) : (
          <>
            <Panel title={t("Who came to learn")} note={range === "all" ? t("Last 30 days") : undefined}>
              <div key={loaded?.range} className="dt-change">
                <StackChart
                  label={t("Who came to learn")}
                  rows={visits}
                  series={[
                    { key: "returning", label: t("Came back"), color: "var(--chart-bar)" },
                    { key: "new", label: t("Joined that day"), color: "var(--chart-orange)" },
                  ]}
                  format={(value) => t("{{count}} people", { count: value })}
                  hint={t("Click to hide or show; Shift-click to keep only this one")}
                />
              </div>
            </Panel>
            {report.lessons.length ? (
              <Panel title={t("How far they are")} note={t("Of those who joined, who finished each lesson")}>
                <Bars label={t("Lessons")} rows={report.lessons.map((lesson, index) => ({
                  id: lesson.id, name: t("Lesson {{count}}: {{title}}", { count: index + 1, title: lesson.title }), part: lesson.done, whole: learners.length, mark: index === steepest.at,
                }))} />
              </Panel>
            ) : null}
            {report.missed.length ? (
              <Panel flush title={t("Most often wrong")} note={t("Worth another line in the explanation")}>
                <ul className="mt-2 divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
                  {report.missed.map((row) => (
                    <li key={`${row.set_id}-${row.question}`}>
                      <Link href={setHref(row.set_id)} className="flex items-center gap-4 px-5 py-3 text-[14px] hover:bg-[var(--surface-hover)]">
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1"><InlineMarkdown content={row.question} /></span>
                          <span className="block text-[12px] text-[var(--muted-foreground)]">{row.title} · {t("{{count}} answered", { count: row.answered })}</span>
                        </span>
                        <span className="tabular-nums">{t("{{percent}} wrong", { percent: percent(row.error_rate, 1) })}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            {report.paths.map((path) => (
              <PathPoints key={path.template_id} kind={kind} itemId={itemId} templateId={path.template_id} title={path.title} />
            ))}
            {isCourse && report.practice_sets.length > 0 ? (
              <Panel title={t("Practice sets in this course")} note={t("Each one's own results")}>
                <ul className="flex flex-wrap gap-2">
                  {report.practice_sets.map((setId) => (
                    <li key={setId}><Link href={setHref(setId)} className={pageActionClass("secondary")}>{setTitles.get(setId) || t("Practice set")}</Link></li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            <section className="mt-6" aria-labelledby="report-people">
              <h2 id="report-people" className="mb-3 text-[15px] font-semibold">{t("Who joined")}<span className="ml-2 text-[13px] font-normal text-[var(--muted-foreground)]">{isCourse ? t("Only what happened in this course is shown.") : t("Only what happened in this path is shown.")}</span></h2>
              {learners.length > 10 ? <FilterBar values={{ people: query }} onChange={(next) => setQuery(next.people ?? "")} search={{ key: "people", placeholder: t("Search a name") }} /> : null}
              <DataTable label={t("Who joined")} storageKey="report-people" rowTestId="learner-row" rows={shown} rowKey={(row) => row.id} columns={columns} selectedKey={selected} onSelect={(row) => setSelected(row.id)} />
            </section>
          </>
        )}
      </PageContainer>
    </ListDetail>
  );
}

interface BarRow { id: string; name: string; part: number; whole: number; mark?: boolean }
const FEW = 8;

/** Shares as bars, a row each; a long list begins with the first few. */
function Bars({ label, rows }: { label: string; rows: readonly BarRow[] }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FEW);
  return (
    <>
      <ul aria-label={label} className="space-y-2.5 text-[13px]">
        {shown.map((row) => {
          const share = row.whole ? Math.round((100 * row.part) / row.whole) : 0;
          return (
            <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)_auto]">
              <span className="truncate" title={row.name}>{row.name}</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-[var(--muted)] max-sm:order-last max-sm:col-span-2">
                <span className="dt-grow-x block h-full rounded-full" style={{ width: `${share}%`, background: row.mark ? "var(--primary)" : "var(--chart-bar)" }} />
              </span>
              <span className="whitespace-nowrap text-right tabular-nums text-[var(--muted-foreground)]">{t("{{done}} / {{total}} · {{percent}}%", { done: row.part, total: row.whole, percent: share })}</span>
            </li>
          );
        })}
      </ul>
      {rows.length > FEW ? (
        <button type="button" className="dt-link mt-3 text-[13px]" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t("Show fewer") : t("Show all {{count}}", { count: rows.length })}</button>
      ) : null}
    </>
  );
}

/** One path: how many learners have mastered each knowledge point, the shakiest first. */
function PathPoints({ kind, itemId, templateId, title }: { kind: ReportKind; itemId: string; templateId: string; title: string }) {
  const { t } = useTranslation();
  const [data, setData] = useState<ReportPoints | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    getReportPoints(kind, itemId, templateId)
      .then((next) => alive && setData(next))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [kind, itemId, templateId, t]);
  const rows = useMemo(() => [...(data?.points ?? [])]
    .sort((a, b) => a.mastered / (a.students || 1) - b.mastered / (b.students || 1))
    .map((point) => ({ id: point.id, name: point.name, part: point.mastered, whole: point.students })), [data]);
  return (
    <Panel aria-label={t("Knowledge points of {{title}}", { title })} title={t("Mastered points")} note={title}>
      {error ? <p role="alert" className="text-[13px] text-destructive">{error}</p>
        : !data ? <span className="dt-sk block h-24 w-full" />
        : rows.length === 0 ? <p className="text-[13px] text-[var(--muted-foreground)]">{t("No learner has started it yet.")}</p>
        : <Bars label={t("Mastered points")} rows={rows} />}
    </Panel>
  );
}

/** One learner on this item, beside the page: lessons, practice results and each point. Nothing to do to them. */
function LearnerDetailView({ kind, itemId, row }: { kind: ReportKind; itemId: string; row: LearnerRow }) {
  const { t, i18n } = useTranslation();
  const [detail, setDetail] = useState<LearnerDetail | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    getLearnerDetail(kind, itemId, row.id)
      .then((next) => alive && setDetail(next))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [kind, itemId, row.id, t]);
  const last = row.overall.last_activity;
  return (
    <section aria-label={t("Details of {{name}}", { name: row.username })} className="dt-change" data-testid="learner-detail">
      <DetailHead title={row.username} meta={last ? t("Last studied {{when}}", { when: formatRelativeTime(last, i18n?.language) }) : t("Has not started yet")} />
      {error ? <p role="alert" className="px-5 py-4 text-[13px] text-destructive">{error}</p> : null}
      {!detail && !error ? <div aria-busy="true" className="space-y-3 p-5"><span className="dt-sk block h-4 w-40" /><span className="dt-sk block h-24 w-full" /></div> : null}
      {detail?.tasks ? (
        <DetailSection title={t("Lessons done")}><ProgressCell value={detail.tasks.total ? detail.tasks.done / detail.tasks.total : 0} label={`${detail.tasks.done} / ${detail.tasks.total}`} /></DetailSection>
      ) : null}
      {detail?.practice_sets.length ? (
        <DetailSection title={t("Practice")}>
          <ul className="space-y-2.5 text-[13px]">
            {detail.practice_sets.map((set) => (
              <li key={set.set_id}>
                <span className="block font-medium">{set.title}</span>
                <span className="text-[var(--muted-foreground)]">
                  {t("First {{first}} / {{max}} · best {{best}} / {{bestMax}} · {{count}} attempts", {
                    first: set.first_score, max: set.max_score, best: set.best_score, bestMax: set.best_max_score, count: set.attempts,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </DetailSection>
      ) : null}
      {detail && detail.paths.length === 0 && detail.practice_sets.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-[var(--muted-foreground)]">{t("Nothing learned here yet.")}</p>
      ) : null}
      {detail?.paths.map((path) => (
        <DetailSection key={path.template_id} title={path.title}>
          <p className="mb-3 text-[12px] text-[var(--muted-foreground)]">{t("{{correct}} correct · {{partial}} partial · {{incorrect}} wrong", { ...path.attempts })}</p>
          <ul className="space-y-2.5">
            {(path.knowledge_points ?? []).map((kp, index) => (
              <li key={kp.id || index} className="text-[13px]">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate" title={kp.name}>{kp.name}</span>
                  <span aria-hidden="true" className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--muted)]">
                    <span className={`dt-grow-x block h-full rounded-full ${kp.mastered ? "bg-success" : "bg-[var(--brand)]"}`} style={{ width: `${Math.round(kp.mastery * 100)}%` }} />
                  </span>
                  <span className="w-9 text-right tabular-nums text-[var(--muted-foreground)]">{Math.round(kp.mastery * 100)}%</span>
                </div>
                {(kp.answers ?? 0) > 0 ? (
                  <p className="text-[12px] text-[var(--muted-foreground)]">
                    {t("{{answers}} answers, {{wrong}} wrong", { answers: kp.answers, wrong: kp.wrong ?? 0 })}
                    {kp.stuck_days != null && ` · ${t("stuck for {{days}} days", { days: kp.stuck_days })}`}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </DetailSection>
      ))}
    </section>
  );
}
