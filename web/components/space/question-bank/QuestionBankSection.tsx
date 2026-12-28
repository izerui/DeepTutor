"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CheckCheck, ClipboardList, FilePlus2, Inbox, Search, Settings2, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { LearningEmptyState, LearningErrorState, LearningSkeleton } from "@/components/learning/LearningShell";
import { PageContainer } from "@/components/layout/FeaturePage";
import { runBatch } from "@/lib/batch";
import { confirmAction } from "@/lib/confirm";
import type { AssessmentSource, NotebookEntry, ScoreTrend } from "@/lib/notebook-api";
import { notify } from "@/lib/notifications";
import { createSet, questionsFromBank, updateSet } from "@/lib/practice-sets-api";
import { serverMessage } from "@/lib/server-message";
import { similarQuestions } from "@/lib/workbench-api";
import { Button } from "@/shared/ui/Button";
import { DataTable, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { FilterBar, type FilterField } from "@/shared/ui/FilterBar";
import { ListDetail } from "@/shared/ui/ListDetail";
import CategoryManager from "./CategoryManager";
import CategoryMenu from "./CategoryMenu";
import QuestionDetail, { QuestionStem, SOURCE_LABELS } from "./QuestionDetail";
import { useQuestionBank, type BankScope } from "./useQuestionBank";

const PAGE = 60;
const SCOPES = ["wrong", "unresolved", "bookmarked", "uncategorized"] as const;
const TRENDS: [ScoreTrend, string][] = [["new", "First Attempt"], ["improved", "Improved"], ["declined", "Declined"], ["unchanged", "Unchanged"]];

/**
 * The questions themselves (docs/design/prototype/mistakes.html): a table with
 * the knowledge point, how often it went wrong and when it returns; ticked
 * rows can be practised, turned into a practice set, tagged or closed
 * together; the chosen one is answered and read beside the list.
 *
 * Everything stateful lives in ``useQuestionBank``; the server searches,
 * filters and pages, so a condition here covers the whole bank.
 */
export default function QuestionBankSection({
  header,
  courseId = "",
  initialScope,
  onPractice,
  onChanged,
}: {
  /** The page's title row and tabs, inside the same scrolling column. */
  header?: ReactNode;
  courseId?: string;
  /** Which part of the bank this list is about, e.g. the open mistakes. */
  initialScope?: BankScope;
  onPractice: (ids: number[]) => void;
  onChanged?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const bank = useQuestionBank({ courseId, initialScope });
  const { stats, scope, setScope, reviewFilters, setReviewFilters, setSearchInput } = bank;
  const mistakes = initialScope?.kind === "unresolved";
  useEffect(() => {
    onChanged?.();
  }, [stats, onChanged]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const [making, setMaking] = useState<{ ids: number[]; clear: () => void } | null>(null);
  const [busy, setBusy] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const current = bank.items.find((item) => item.id === chosen) ?? bank.items[0];
  const failed = useCallback((error: unknown) => notify(error instanceof Error ? serverMessage(error.message, t) : String(error), { tone: "error" }), [t]);

  const columns = useMemo<Column<NotebookEntry>[]>(() => {
    const day = (seconds: number) => {
      const today = new Date().setHours(0, 0, 0, 0);
      return seconds * 1000 < today + 86_400_000
        ? <span className="font-medium text-[var(--primary)]">{t("Today")}</span>
        : new Date(seconds * 1000).toLocaleDateString(i18n.language || undefined, { month: "short", day: "numeric" });
    };
    const none = <span className="text-[var(--muted-foreground)]">—</span>;
    return [
      { key: "question", header: t("Question"), cell: (entry) => <QuestionStem entry={entry} short /> },
      {
        key: "point", header: t("Knowledge points"), hideBelow: "lg", className: "max-w-[180px]", phone: "second", sort: (entry) => entry.knowledge_point_name,
        cell: (entry) => entry.knowledge_point_name?.trim()
          ? <span className="line-clamp-1 w-fit rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium">{entry.knowledge_point_name}</span>
          : <span className="text-[13px] text-[var(--muted-foreground)]">{t(SOURCE_LABELS[entry.source] || "Unknown Source")}</span>,
      },
      { key: "wrong", header: t("Times wrong"), align: "right", hideBelow: "xl", sort: (entry) => Number(entry.practice?.wrong_count ?? 0), cell: (entry) => Number(entry.practice?.wrong_count ?? 0) || none },
      {
        key: "answer", header: t("Last answer"), hideBelow: "xl", className: "max-w-[160px]",
        cell: (entry) => { const answer = (entry.practice?.last_answer || entry.user_answer || "").trim(); return answer ? <span className="line-clamp-1 text-[13px] text-[var(--ink-secondary)]">{answer}</span> : none; },
      },
      {
        key: "due", header: t("Comes back"), align: "right", phone: "end", className: "whitespace-nowrap text-[13px]", sort: (entry) => (entry.practice?.due_at && !entry.resolved ? entry.practice.due_at : null),
        cell: (entry) => entry.resolved ? <span className="text-[var(--success)]">{t("Resolved")}</span> : entry.practice?.due_at ? day(entry.practice.due_at) : none,
      },
    ];
  }, [i18n.language, t]);

  /* ── Conditions ── */
  const values: Record<string, string> = {
    q: bank.searchInput,
    scope: !mistakes && scope.kind !== "all" && scope.kind !== "category" ? scope.kind : "",
    tag: scope.kind === "category" ? String(scope.categoryId) : "",
    source: reviewFilters.source,
    material: reviewFilters.materialId,
    trend: reviewFilters.scoreTrend,
    sort: bank.sort === "oldest" ? "oldest" : "",
  };
  const base = useMemo<BankScope>(() => initialScope ?? { kind: "all" }, [initialScope]);
  const fields: FilterField[] = [
    ...(mistakes ? [] : [{
      key: "scope", label: t("Show"), any: t("All questions"),
      options: SCOPES.map((kind) => ({ value: kind, label: `${t({ wrong: "Wrong Only", unresolved: "Needs Review", bookmarked: "Bookmarked", uncategorized: "Untagged" }[kind])} ${stats[kind]}` })),
    }]),
    { key: "tag", label: t("Tag"), any: t("All tags"), options: bank.categories.map((category) => ({ value: String(category.id), label: `${category.name} ${category.entry_count}` })) },
    { key: "source", label: t("Source"), any: t("All Sources"), options: (Object.entries(SOURCE_LABELS) as [AssessmentSource, string][]).map(([value, label]) => ({ value, label: t(label) as string })) },
    { key: "material", more: true, label: t("Reading material"), any: t("All Materials"), options: bank.materials.filter((item) => !reviewFilters.source || item.source === reviewFilters.source).map((item) => ({ value: item.material_id, label: item.material_title })) },
    { key: "trend", more: true, label: t("Score Trend"), any: t("All Trends"), options: TRENDS.map(([value, label]) => ({ value, label: t(label) as string })) },
    { key: "sort", more: true, label: t("Order"), any: t("Newest first"), options: [{ value: "oldest", label: t("Oldest first") }] },
  ];
  const onChange = (next: Record<string, string>) => {
    if ("q" in next) setSearchInput(next.q);
    if ("tag" in next && next.tag) setScope({ kind: "category", categoryId: Number(next.tag) });
    else if ("scope" in next && next.scope) setScope({ kind: next.scope as (typeof SCOPES)[number] });
    else if ("tag" in next || "scope" in next) setScope(base);
    if ("sort" in next) bank.setSort(next.sort === "oldest" ? "oldest" : "recent");
    if ("source" in next || "material" in next || "trend" in next) {
      setReviewFilters({
        source: ("source" in next ? next.source : reviewFilters.source) as AssessmentSource | "",
        // Another source has other materials.
        materialId: "material" in next ? next.material : "source" in next ? "" : reviewFilters.materialId,
        scoreTrend: ("trend" in next ? next.trend : reviewFilters.scoreTrend) as ScoreTrend | "",
      });
    }
  };
  const narrowed = Boolean(values.q || values.scope || values.tag || values.source || values.material || values.trend);

  /* ── Acting on several ── */
  const moreLike = (ids: number[]) => {
    setBusy(true);
    similarQuestions(ids.slice(0, 20), 5, i18n.language?.startsWith("zh") ? "zh" : "en")
      .then((made) => onPractice(made.entry_ids)).catch(failed).finally(() => setBusy(false));
  };
  const closeAll = async (entries: NotebookEntry[], clear: () => void) => {
    const rows = new Map(entries.filter((entry) => !entry.resolved).map((entry) => [String(entry.id), entry]));
    try {
      const { complete } = await runBatch({
        title: t("Marking {{count}} questions as learned", { count: rows.size }),
        items: [...rows].map(([key, entry]) => ({ key, label: entry.question })),
        work: async (key) => { if (!(await bank.toggleResolved(rows.get(key)!))) throw new Error(t("Save failed.")); },
        said: (count) => t("{{count}} questions marked as learned", { count }),
        action: (done) => ({ label: t("Undo"), run: () => void (async () => { for (const key of done) await bank.toggleResolved({ ...rows.get(key)!, resolved: true }); })() }),
      });
      if (complete) clear();
    } catch (reason) {
      failed(reason);
    }
  };

  const body = bank.loading ? (
    <LearningSkeleton count={5} />
  ) : bank.error ? (
    <LearningErrorState message={bank.error} onRetry={() => void bank.refresh()} />
  ) : bank.items.length === 0 ? (
    <LearningEmptyState
      icon={values.q ? <Search size={20} aria-hidden="true" /> : scope.kind === "uncategorized" ? <Inbox size={20} aria-hidden="true" /> : <ClipboardList size={20} aria-hidden="true" />}
      title={values.q
        ? t("No matching questions")
        : scope.kind === "uncategorized" ? t("Everything is filed")
          : narrowed ? t("Nothing in this view")
            : mistakes ? t("No open mistakes")
              : courseId ? t("No questions from this subject yet") : t("No entries yet")}
      description={values.q
        ? t("Try a different word, or clear the search to see everything.")
        : scope.kind === "uncategorized" ? t("No questions are waiting to be sorted into a category.")
          : narrowed ? t("Switch to another filter to see your other questions.")
            : mistakes ? t("What you get wrong lands here by itself, with the reason.")
              : courseId ? t("Questions you answer in this subject's conversations collect here.") : t("Questions from your quizzes will appear here.")}
    />
  ) : (
    <DataTable
      label={t(mistakes ? "Mistakes" : "Question Bank")}
      storageKey="questions"
      rows={bank.items}
      rowKey={(entry) => String(entry.id)}
      rowTestId="question-row"
      columns={columns}
      selectedKey={current ? String(current.id) : null}
      onSelect={(entry) => { setChosen(entry.id); setOpen(true); }}
      className={bank.refreshing ? "opacity-60 transition-opacity" : undefined}
      paging={{ page: bank.page + 1, pages: Math.max(1, Math.ceil(bank.total / PAGE)), total: bank.total, onPage: (page) => bank.setPage(page - 1) }}
      bulk={{
        disabled: (entry) => bank.pendingIds.has(entry.id),
        actions: (entries, clear) => {
          const ids = entries.map((entry) => entry.id);
          const done = async (work: Promise<boolean>) => { const ok = await work; if (ok) clear(); return ok; };
          return (
            <>
              <Button size="sm" variant="secondary" onClick={() => onPractice(ids)}>{t("Practise them")}</Button>
              <Button size="sm" variant="secondary" onClick={() => setMaking({ ids, clear })}><FilePlus2 size={14} aria-hidden="true" />{t("Make a practice set")}</Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => moreLike(ids)}><Sparkles size={14} aria-hidden="true" />{busy ? t("Generating…") : t("New questions like these")}</Button>
              <CategoryMenu categories={bank.categories} label={t("Add tag") as string} align="left" variant="outlined"
                onPick={(id) => done(bank.fileEntries(ids, id))} onCreate={(name) => done(bank.fileIntoNewCategory(ids, name))} />
              {scope.kind === "category" ? <Button size="sm" variant="secondary" onClick={() => void done(bank.unfileEntries(ids, scope.categoryId))}>{t("Remove tag")}</Button> : null}
              {entries.some((entry) => !entry.resolved && entry.practice?.is_mistake) ? (
                <Button size="sm" variant="secondary" onClick={() => void closeAll(entries, clear)}><CheckCheck size={14} aria-hidden="true" />{t("Mark Resolved")}</Button>
              ) : null}
            </>
          );
        },
      }}
    />
  );

  return (
    <ListDetail
      open={open}
      onClose={close}
      closeLabel={t("Close") as string}
      detailLabel={t("Question") as string}
      detail={!bank.loading && !bank.error && current ? (
        <div key={current.id} className="dt-change">
          <QuestionDetail
            entry={current}
            categories={bank.categories}
            disabled={bank.pendingIds.has(current.id)}
            onToggleBookmark={() => void bank.toggleBookmark(current)}
            onToggleResolved={() => {
              void bank.toggleResolved(current).then((ok): unknown => ok && notify(t(current.resolved ? "It will come back for review" : "Marked as learned"), {
                action: { label: t("Undo"), run: () => void bank.toggleResolved({ ...current, resolved: !current.resolved }) },
              }));
            }}
            onDelete={() => void confirmAction(t("Delete this entry?"), t("Delete")).then((yes): unknown => yes && bank.removeEntry(current))}
            onFile={(categoryId) => bank.fileEntries([current.id], categoryId)}
            onUnfile={(categoryId) => bank.unfileEntries([current.id], categoryId)}
            onCreateAndFile={(name) => bank.fileIntoNewCategory([current.id], name)}
            onPractised={() => void bank.refresh()}
          />
        </div>
      ) : null}
    >
      <PageContainer>
        {header}
        {!bank.loading && (bank.items.length > 0 || narrowed || scope.kind !== base.kind) ? (
          <FilterBar fields={fields} values={values} onChange={onChange} search={{ key: "q", placeholder: t("Search questions and answers…") }}>
            <button type="button" aria-expanded={managing} onClick={() => setManaging((value) => !value)}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] font-medium shadow-[var(--shadow-control)] hover:border-[var(--border-hover)] aria-expanded:bg-[var(--muted)]">
              <Settings2 size={14} strokeWidth={1.8} aria-hidden="true" />{t("Manage tags")}
            </button>
          </FilterBar>
        ) : null}
        {managing ? <div className="mb-3"><CategoryManager categories={bank.categories} onCreate={bank.addCategory} onRename={bank.renameExistingCategory} onDelete={bank.removeCategory} /></div> : null}
        {body}
      </PageContainer>
      {making ? <MakeSetDialog ids={making.ids} onClose={() => setMaking(null)} onMade={() => { making.clear(); setMaking(null); }} /> : null}
    </ListDetail>
  );
}

/** Ticked questions become a practice set of one's own: a paper to sit, or to share. */
function MakeSetDialog({ ids, onClose, onMade }: { ids: number[]; onClose: () => void; onMade: () => void }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [title, setTitle] = useState(() => t("Mistakes of {{date}}", { date: new Date().toLocaleDateString(i18n.language || undefined, { month: "long", day: "numeric" }) }) as string);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const make = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      // The questions first: a set is only created once there is something to put in it.
      const questions = await questionsFromBank(ids);
      const set = await createSet(title.trim());
      await updateSet(set.id, { questions });
      onMade();
      notify(t("“{{title}}” is ready, {{count}} questions", { title: set.title, count: questions.length }), {
        tone: "success",
        action: { label: t("Open it"), run: () => router.push(`/practice-sets?set=${encodeURIComponent(set.id)}`) },
      });
    } catch (reason) {
      setError(reason instanceof Error ? serverMessage(reason.message, t) : String(reason));
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} size="sm" busy={busy} title={t("Make a practice set") as string} description={t("{{count}} questions, in the order of the list", { count: ids.length }) as string} closeLabel={t("Close") as string}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button variant="primary" disabled={busy || !title.trim()} onClick={() => void make()}>{busy ? t("Saving…") : t("Make it")}</Button></>}>
      <label className="block text-[13px] font-medium">{t("Title")}
        <input data-autofocus value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void make(); }}
          className="mt-1.5 h-9 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px]" />
      </label>
      {error ? <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p> : null}
    </Dialog>
  );
}
