"use client";

import { UnderTabs } from "@/components/layout/AreaTabs";
import { FeaturePage, PageHeader, pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage } from "@/components/layout/ListPage";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardList, Plus } from "lucide-react";

import { actionClass, inputClass } from "@/components/common/form-styles";
import { SourceBadge } from "@/components/common/SourceBadge";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import {
  archiveSet,
  createSet,
  listAssigned,
  listMySets,
  listWithdrawable,
  type AssignedSet,
  type PracticeSetSummary,
} from "@/lib/practice-sets-api";
import { confirmAction } from "@/lib/confirm";
import { leaveTo } from "@/lib/leave-guard";
import { useAddressState } from "@/shared/ui/address-state";
import { formatRelativeTime } from "@/lib/relative-time";
import { errorText } from "@/lib/server-message";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { LoadingCard, LoadingRows } from "@/shared/ui/LoadingRows";
import { Panel } from "@/shared/ui/Panel";
import { ReviewItLink, useFinishedUnreviewed } from "@/components/catalog/FinishedReview";
import { WithdrawnBadge, withdrawnText } from "@/components/catalog/Withdrawn";
import { SetEditor } from "./SetEditor";
import { TakeSet } from "./TakeSet";
import { AttemptHistory } from "./AttemptHistory";

/**
 * Practice sets (spec 2026-10-29 §8; spec 2026-11-05): everyone writes and
 * publishes them, and answers the ones they joined.
 *
 * Two tabs under one title: the sets one joined and one's own, with counts.
 */
export default function PracticeSetsHub() {
  const { isAdmin, loading } = useAuthStatus();
  // ``?set=`` opens one directly (a notification, the market's "Continue studying", a report).
  const params = useSearchParams();
  const setParam = params?.get("set") ?? null;

  if (loading) return <LoadingRows count={1} className="m-6"><LoadingCard /></LoadingRows>;
  return (
    <AuthorTabs key={setParam ?? ""} setParam={setParam} tabParam={params?.get("tab") ?? null}
      courseParam={params?.get("course") ?? null} isAdmin={isAdmin} />
  );
}

/** The set last opened from the list, and where the list stood then: its page, order and filters. */
let cameFrom = { set: "", list: "" };

type Part = "mine" | "joined";
const PARTS: { key: Part; label: string }[] = [
  { key: "joined", label: "Practice sets I joined" },
  { key: "mine", label: "My practice sets" },
];

/**
 * The sets one joined, to answer, and one's own sets (traceability #3), each a
 * table with the chosen one's detail. A set being answered or edited takes the
 * whole page. ``?set=`` of a set one does not own opens it to answer.
 */
function AuthorTabs({ setParam, tabParam, courseParam, isAdmin }: {
  setParam: string | null;
  tabParam: string | null;
  courseParam: string | null;
  isAdmin: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [address, setAddress] = useAddressState(["tab"]);
  // A link may name only the set: then it opens in the tab it belongs to, once that is known.
  const [found, setFound] = useState<Part | null>(setParam ? null : isAdmin ? "mine" : "joined");
  const named = (address.tab || tabParam) ?? "";
  const tab: Part | null = PARTS.some(({ key }) => key === named) ? (named as Part) : found;
  const [joined, setJoined] = useState<AssignedSet[] | null>(null);
  const [mine, setMine] = useState<PracticeSetSummary[] | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Part, string>>>({});
  const [creating, setCreating] = useState(false);

  const refresh = useCallback(() => {
    const read = <Row,>(part: Part, load: () => Promise<Row[]>, keep: (rows: Row[]) => void) =>
      Promise.resolve().then(load).then(
        (rows) => { keep(rows ?? []); setErrors((now) => ({ ...now, [part]: undefined })); return rows ?? []; },
        (reason) => { setErrors((now) => ({ ...now, [part]: errorText(reason, t) })); return []; },
      );
    void read("joined", listAssigned, setJoined);
    return read("mine", listMySets, setMine);
  }, [t]);
  useEffect(() => {
    let alive = true;
    void refresh().then((own) => alive && setFound((now) => now ?? (own.some((row) => row.id === setParam) ? "mine" : "joined")));
    return () => {
      alive = false;
    };
  }, [refresh, setParam]);

  // Opening one is a step of its own, so back returns to the list; closing it goes to where that list stood.
  const open = setParam;
  const enter = (id: string, part = tab) => {
    cameFrom = { set: id, list: part === tab ? window.location.search : "" };
    router.push(`/practice-sets?${new URLSearchParams({ set: id, tab: part ?? "" })}`);
  };
  const list = () => `/practice-sets${(cameFrom.set === open && cameFrom.list) || (tab ? `?tab=${tab}` : "")}`;
  const close = () => leaveTo(list(), () => router.push(list()));
  if (tab === null) return <LoadingRows count={1} className="m-6"><LoadingCard /></LoadingRows>;
  if (open && tab === "joined") return <TakeSet key={open} setId={open} back={{ label: t("Back to practice sets"), onBack: close }} />;
  if (open)
    return (
      <FeaturePage>
        <button type="button" className={`${actionClass} mb-3`} onClick={close}>{t("Back to my practice sets")}</button>
        <SetEditor key={open} setId={open} onChanged={() => void refresh()} onDeleted={() => router.replace(list())}
          // Follow-ups §3: ``&course=`` (from a course's report) goes with that set, so it can be added to the course.
          courseId={courseParam} />
      </FeaturePage>
    );

  const counts: Record<Part, number | null> = { joined: joined?.length ?? null, mine: mine?.length ?? null };
  const create = <button type="button" className={pageActionClass("primary")} onClick={() => setCreating(true)}><Plus size={16} aria-hidden />{t("New practice set")}</button>;
  const shared = {
    header: (
      <>
        <PageHeader title={t("Practice sets")} action={create} />
        <UnderTabs
          label={t("Practice sets")}
          className="-mt-1 mb-4"
          items={PARTS.map((item) => ({ key: item.key, label: t(item.label), count: counts[item.key], active: tab === item.key, onSelect: () => setAddress({ tab: item.key }) }))}
        />
      </>
    ),
    onOpen: enter,
    onRetry: () => void refresh(),
    error: errors[tab] ?? null,
  };
  return (
    <>
      {tab === "mine" ? <OwnSets key="mine" {...shared} sets={mine} isAdmin={isAdmin} create={create} /> : <JoinedSets key="joined" {...shared} sets={joined} />}
      <NewSetDialog open={creating} onClose={() => setCreating(false)} onCreated={(id) => {
        setCreating(false);
        enter(id, "mine");
      }} />
    </>
  );
}

interface ListProps {
  header: ReactNode;
  error: string | null;
  onRetry: () => void;
  onOpen: (id: string) => void;
}

const STATUS: Record<PracticeSetSummary["status"], { label: string; tone: string }> = {
  draft: { label: "Draft", tone: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
  published: { label: "Published", tone: "bg-success-surface text-success-foreground" },
  archived: { label: "Archived", tone: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
};
const tag = "whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium";

/** How many times, and which score counts. */
function useRules() {
  const { t } = useTranslation();
  return (set: PracticeSetSummary) => [
    set.attempts_limit ? t("At most {{count}} attempts", { count: set.attempts_limit }) : t("Unlimited attempts"),
    set.score_mode === "first" ? t("Score counts: first attempt") : t("Score counts: best attempt"),
  ];
}

function OwnSets({ header, error, onRetry, onOpen, sets, isAdmin, create }: ListProps & { sets: PracticeSetSummary[] | null; isAdmin: boolean; create: ReactNode }) {
  const { t, i18n } = useTranslation();
  const rules = useRules();
  const columns: Column<PracticeSetSummary>[] = [
    { key: "title", header: t("Name"), sort: (set) => set.title, cell: (set) => <NameCell title={set.title} detail={rules(set).join(" · ")} /> },
    { key: "status", header: t("Status"), phone: "end", sort: (set) => set.status, cell: (set) => <span className={`${tag} ${STATUS[set.status].tone}`}>{t(STATUS[set.status].label)}</span> },
    { key: "answered", header: t("Answered by"), align: "right", hideBelow: "lg", sort: (set) => set.submitted_students ?? 0, cell: (set) => (set.status === "published" ? set.submitted_students ?? 0 : "—") },
    { key: "updated", header: t("Updated"), align: "right", hideBelow: "xl", phone: "second", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (set) => set.updated_at ?? 0, cell: (set) => (set.updated_at ? formatRelativeTime(set.updated_at, i18n?.language) : "—") },
  ];
  return (
    <ListPage
      header={header}
      label={t("My practice sets")}
      storageKey="own-sets"
      rowTestId="my-set-row"
      loading={sets === null && !error}
      error={error}
      onRetry={onRetry}
      rows={sets ?? []}
      rowKey={(set) => set.id}
      columns={columns}
      search={{ placeholder: t("Search a practice set"), text: (set) => [set.title, set.description] }}
      onOpen={(set) => onOpen(set.id)}
      detail={(set) => {
        const published = set.status === "published";
        return (
          <div data-testid="my-set-detail">
            <DetailHead title={set.title} meta={rules(set).join(" · ")}>
              <button type="button" className={pageActionClass("primary")} onClick={() => onOpen(set.id)}>{t("Edit")}</button>
              {published ? <Link href={`/practice-sets/results?set=${encodeURIComponent(set.id)}`} className={pageActionClass("secondary")}>{t("Scores")}</Link> : null}
            </DetailHead>
            {set.description ? <DetailSection title={t("Introduction")}><p className="whitespace-pre-line text-[13px] leading-relaxed">{set.description}</p></DetailSection> : null}
            <DetailSection title={t("Answered by")}>
              {published ? (
                <p className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{set.submitted_students ?? 0}<small className="ml-1.5 text-[13px] font-normal text-[var(--muted-foreground)]">{t("learners answered it")}</small></p>
              ) : <p className="text-[13px] text-[var(--muted-foreground)]">{t("Not published yet; only you can see it.")}</p>}
            </DetailSection>
          </div>
        );
      }}
      below={isAdmin ? <WithdrawSection /> : null}
      empty={{
        icon: <ClipboardList size={20} strokeWidth={1.8} aria-hidden />,
        title: t("No practice sets yet."),
        description: t("Write questions yourself, take them from your question bank, or have AI make them from a book."),
        action: create,
      }}
    />
  );
}

/** Administrators withdraw other people's published sets; they never edit them (D10). */
function WithdrawSection() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<(PracticeSetSummary & { owner: string })[] | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(() => {
    listWithdrawable().then(setSets, (reason) => setError(errorText(reason, t)));
  }, [t]);
  useEffect(refresh, [refresh]);
  if (!sets?.length && !error) return null;
  return (
    <Panel title={t("Published by others")} className="mt-4">
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      <ul className="-my-2 divide-y divide-[var(--border-soft)]">
        {(sets ?? []).map((set) => (
          <li key={set.id} className="flex items-center gap-3 py-2 text-[14px]">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{set.title}</span>
              <span className="text-[12px] text-[var(--muted-foreground)]">{set.owner}</span>
            </span>
            <button type="button" className={actionClass}
              onClick={() => {
                void confirmAction(t("Withdraw this practice set? Learners will no longer see it."), t("Withdraw"))
                  .then((yes) => (yes ? archiveSet(set.id).then(refresh) : undefined))
                  .catch((reason) => setError(errorText(reason, t)));
              }}>
              {t("Withdraw")}
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** The sets one joined from the market, to answer. */
function JoinedSets({ header, error, onRetry, onOpen, sets }: ListProps & { sets: AssignedSet[] | null }) {
  const { t } = useTranslation();
  const rules = useRules();
  const finishedUnreviewed = useFinishedUnreviewed(sets?.length ?? 0);
  const [historyOf, setHistoryOf] = useState<AssignedSet | null>(null);
  const columns: Column<AssignedSet>[] = [
    {
      key: "title", header: t("Name"), sort: (set) => set.title,
      cell: (set) => <NameCell title={<>{set.title}{set.unavailable || set.unlisted ? <span className="ml-2"><WithdrawnBadge unavailable={set.unavailable} /></span> : null}</>} detail={<SourceBadge provenance={set.provenance ?? { kind: "shared", name: set.teacher }} />} />,
    },
    { key: "questions", header: t("Number of questions"), align: "right", hideBelow: "lg", sort: (set) => set.question_count ?? 0, cell: (set) => set.question_count ?? "—" },
    {
      key: "best", header: t("Best score"), align: "right", phone: "end", sort: (set) => (set.best_score === null || !set.max_score ? null : set.best_score / set.max_score),
      cell: (set) => set.best_score !== null ? <span className="whitespace-nowrap">{set.best_score} / {set.max_score}</span> : <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{set.submissions ? t("Submitted") : t("Not answered yet")}</span>,
    },
    { key: "tries", header: t("Attempts"), align: "right", hideBelow: "xl", sort: (set) => set.submissions, cell: (set) => (set.attempts_limit ? `${set.submissions} / ${set.attempts_limit}` : set.submissions || "—") },
  ];
  return (
    <>
      <ListPage
        header={header}
        label={t("Practice sets I joined")}
        storageKey="joined-sets"
        rowTestId="joined-set"
        loading={sets === null && !error}
        error={error}
        onRetry={onRetry}
        rows={sets ?? []}
        rowKey={(set) => set.id}
        columns={columns}
        search={{ placeholder: t("Search a practice set"), text: (set) => [set.title, set.teacher] }}
        onOpen={(set) => onOpen(set.id)}
        detail={(set) => {
          const left = set.attempts_limit ? Math.max(0, set.attempts_limit - set.submissions) : null;
          return (
            <div data-testid="joined-set-detail">
              <DetailHead title={set.title} meta={[set.teacher, set.question_count ? t("{{count}} questions", { count: set.question_count }) : ""].filter(Boolean).join(" · ")}>
                {set.unavailable ? (
                  // Polish batch §1: kept with why; one's results stay readable, nothing to answer.
                  set.submissions > 0 ? <button type="button" className={pageActionClass("secondary")} onClick={() => onOpen(set.id)}>{t("View my results")}</button> : null
                ) : (
                  <button type="button" className={pageActionClass("primary")} disabled={left === 0 && !set.submissions} onClick={() => onOpen(set.id)}>{set.submissions > 0 ? t("Answer again") : t("Start")}</button>
                )}
                {set.submissions > 0 ? <button type="button" className={pageActionClass("secondary")} onClick={() => setHistoryOf(set)}>{t("Answer history")}</button> : null}
              </DetailHead>
              {set.unavailable ? (
                <DetailSection title={t("No longer answered")}><p className="text-[13px]" data-testid="set-unavailable">{withdrawnText(set.unavailable, t)}</p></DetailSection>
              ) : null}
              <DetailSection title={t("Best score")} note={left !== null ? t("{{count}} attempts left", { count: left }) : undefined}>
                {set.best_score !== null ? <p data-testid="set-best-score" className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{set.best_score} / {set.max_score}</p>
                  : <p className="text-[13px] text-[var(--muted-foreground)]">{set.submissions ? t("Submitted") : t("Not answered yet")}</p>}
              </DetailSection>
              <DetailSection title={t("Answering rules")}>
                <ul className="space-y-1 text-[13px]">{rules(set).map((rule) => <li key={rule}>{rule}</li>)}</ul>
                {!set.unavailable && finishedUnreviewed("practice_set", set.id) ? <p className="mt-3"><ReviewItLink kind="practice_set" id={set.id} /></p> : null}
              </DetailSection>
            </div>
          );
        }}
        note={t("Questions you get wrong in a submitted set go to your mistakes and into today's review.")}
        below={
          <p className="mt-3 text-[13px] text-[var(--muted-foreground)]"><Link href="/learning/practice?tab=mistakes" className="dt-link">{t("Open the mistake book")}</Link></p>
        }
        empty={{
          // Polish batch §4: an empty list leads to the market.
          icon: <ClipboardList size={20} strokeWidth={1.8} aria-hidden />,
          title: t("You have not joined any practice sets yet."),
          description: t("Practice sets you join from the learning market appear here."),
          action: <Link href="/market?kind=practice_set" className={pageActionClass("primary")}>{t("Find practice sets in the market")}</Link>,
        }}
      />
      {historyOf && <AttemptHistory set={historyOf} onClose={() => setHistoryOf(null)} />}
    </>
  );
}

function NewSetDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const create = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await createSet(title.trim());
      setTitle("");
      onCreated(created.id);
    } catch (reason) {
      setError(errorText(reason, t));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} size="sm" busy={busy} title={t("New practice set")} closeLabel={t("Close") as string}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button disabled={!title.trim() || busy} onClick={() => void create()}>{t("Create and add questions")}</Button></>}>
      <label className="grid gap-1.5 text-[13px] font-medium">
        {t("New practice set title")}
        <input data-autofocus className={inputClass} value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void create(); }} />
      </label>
      {error && <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p>}
    </Dialog>
  );
}
