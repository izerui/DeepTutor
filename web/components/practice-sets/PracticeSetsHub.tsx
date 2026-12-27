"use client";
import { PageContainer, PageHeader, pageActionClass } from "@/components/layout/FeaturePage";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { LoadingCard, LoadingRows } from "@/shared/ui/LoadingRows";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardList, Flag, PenLine, Plus } from "lucide-react";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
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
import { ReviewItLink, useFinishedUnreviewed } from "@/components/catalog/FinishedReview";
import { WithdrawnBadge, withdrawnText } from "@/components/catalog/Withdrawn";
import { SetEditor } from "./SetEditor";
import { TakeSet } from "./TakeSet";
import { AttemptHistory } from "./AttemptHistory";

/**
 * Practice sets (spec 2026-10-29 §8; spec 2026-11-05): everyone writes and
 * publishes them, and answers the ones they joined.
 *
 * Prototype practice-sets.html: a side menu (the sets one joined, one's own,
 * with counts, and where wrong answers go), the chosen part beside it. On a
 * phone the menu becomes the segmented tabs above the part.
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

type Part = "mine" | "joined";
const PARTS: { key: Part; icon: typeof Flag; label: string; description: string }[] = [
  {
    key: "joined", icon: Flag, label: "Practice sets I joined",
    description: "Practice sets you joined from the learning market or a course. Scores follow the rules their author set.",
  },
  {
    key: "mine", icon: PenLine, label: "My practice sets",
    description: "The practice sets you wrote; you are their author. Authors see the scores, with no rankings or comments.",
  },
];

/**
 * The sets one joined, to answer, and one's own sets (traceability #3).
 * ``?set=`` of a set one does not own opens it to answer.
 */
function AuthorTabs({ setParam, tabParam, courseParam, isAdmin }: {
  setParam: string | null;
  tabParam: string | null;
  courseParam: string | null;
  isAdmin: boolean;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Part | null>(() =>
    setParam ? null : tabParam === "joined" ? "joined" : tabParam === "mine" || isAdmin ? "mine" : "joined",
  );
  // The set named in the address opens once, in the tab it belongs to.
  const [openSet, setOpenSet] = useState<string | null>(setParam);
  // How many in each part, read again on switching (a set may have been made or joined meanwhile).
  const [counts, setCounts] = useState<Record<Part, number | null>>({ joined: null, mine: null });

  useEffect(() => {
    if (tab !== null || !setParam) return;
    let alive = true;
    listMySets()
      .then((rows) => alive && setTab(rows.some((row) => row.id === setParam) ? "mine" : "joined"))
      .catch(() => alive && setTab("mine"));
    return () => {
      alive = false;
    };
  }, [tab, setParam]);

  useEffect(() => {
    let alive = true;
    const count = (part: Part, read: () => Promise<unknown[]>) =>
      Promise.resolve()
        .then(read)
        .then((rows) => alive && Array.isArray(rows) && setCounts((current) => ({ ...current, [part]: rows.length })))
        .catch(() => {});
    void count("joined", listAssigned);
    void count("mine", listMySets);
    return () => {
      alive = false;
    };
  }, [tab]);

  // Bumped by the header's "New practice set": the title field takes focus.
  const [createRequest, setCreateRequest] = useState(0);
  const choose = (next: Part) => {
    setOpenSet(null);
    setTab(next);
  };
  const part = PARTS.find((item) => item.key === tab);
  return (
    <div className="flex h-full min-h-0 bg-[var(--background)]">
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-[var(--border)] px-2.5 pb-6 pt-4 md:flex">
        <p className="px-2.5 pb-2 text-[12px] font-medium text-[var(--muted-foreground)]">{t("Practice sets")}</p>
        <nav aria-label={t("Practice sets")} className="space-y-0.5">
          {PARTS.map((item) => {
            const active = tab === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => choose(item.key)}
                className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${active ? "border-[var(--border)] bg-[var(--card)] font-semibold text-[var(--foreground)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]" : "border-transparent text-[var(--foreground)] hover:bg-[var(--secondary)]"}`}
              >
                <Icon size={15} strokeWidth={1.8} aria-hidden className="shrink-0 text-[var(--muted-foreground)]" />
                <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>
                {counts[item.key] !== null && (
                  <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">{counts[item.key]}</span>
                )}
              </button>
            );
          })}
        </nav>
        <p className="mx-2.5 mt-4 border-t border-[var(--border)] pt-4 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
          {t("Questions you get wrong in a submitted set go to your mistakes and into today's review.")}{" "}
          <Link href="/learning/practice?tab=mistakes" className="text-[var(--foreground)] underline underline-offset-2">
            {`${t("Practice")} › ${t("Mistakes")}`}
          </Link>
        </p>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <PageContainer>
          <div className="space-y-6">
            <SegmentedTabs
              className="md:hidden"
              ariaLabel={t("Practice sets")}
              items={PARTS.map((item) => ({ key: item.key, label: t(item.label) }))}
              value={tab}
              onChange={choose}
            />
            {tab === null ? (
              <LoadingRows count={1}><LoadingCard /></LoadingRows>
            ) : (
              <>
                {part && (
                  <PageHeader
                    title={t(part.label)}
                    description={t(part.description)}
                    action={
                      <button
                        type="button"
                        className={pageActionClass("primary")}
                        onClick={() => {
                          if (tab !== "mine") choose("mine");
                          setCreateRequest((n) => n + 1);
                        }}
                      >
                        <Plus size={16} aria-hidden />
                        {t("New practice set")}
                      </button>
                    }
                  />
                )}
                {tab === "mine" ? (
                  <AuthorView initialSet={openSet} courseParam={openSet ? courseParam : null} createRequest={createRequest} onCreateHandled={() => setCreateRequest(0)} />
                ) : (
                  <JoinedView initialSet={openSet} />
                )}
              </>
            )}
          </div>
        </PageContainer>
      </main>
    </div>
  );
}

const statusLabel: Record<PracticeSetSummary["status"], string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

function AuthorView({ initialSet, courseParam, createRequest = 0, onCreateHandled }: { initialSet: string | null; courseParam: string | null; createRequest?: number; onCreateHandled?: () => void }) {
  const { t } = useTranslation();
  const { isAdmin } = useAuthStatus();
  const [sets, setSets] = useState<PracticeSetSummary[] | null>(null);
  // ``?set=`` of one's own set opens it (e.g. from a course's report).
  const [selected, setSelected] = useState<string | null>(initialSet);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    listMySets()
      .then(setSets)
      .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
  }, [t]);
  useEffect(refresh, [refresh]);
  const titleInput = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!createRequest) return;
    // The editor (if one was open) gives way to the list first, then the field takes the caret.
    requestAnimationFrame(() => {
      setSelected(null);
      requestAnimationFrame(() => titleInput.current?.focus());
    });
    onCreateHandled?.();
  }, [createRequest, onCreateHandled]);

  const create = async () => {
    try {
      const created = await createSet(title.trim());
      setTitle("");
      setSelected(created.id);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : String(err));
    }
  };

  if (selected) {
    // Prototype practice-sets.html: the editor takes the page, with a way back to the cards.
    return (
      <div className="space-y-3">
        <button type="button" className={actionClass} onClick={() => { setSelected(null); refresh(); }}>
          {t("Back to my practice sets")}
        </button>
        <SetEditor key={selected} setId={selected} onChanged={refresh} onDeleted={() => { setSelected(null); refresh(); }}
          // Follow-ups §3: ``&course=`` (from a course's report) goes with that set, so it can be added to the course.
          courseId={courseParam && selected === initialSet ? courseParam : null} />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <form
        className="flex max-w-md gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) void create();
        }}
      >
        <input
          ref={titleInput}
          className={inputClass}
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("New practice set title")}
          aria-label={t("New practice set title")}
        />
        <button type="submit" className={`${actionClass} shrink-0`} disabled={!title.trim()}>
          {t("Create")}
        </button>
      </form>
      {error && <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>}
      {sets === null ? (
        <LoadingRows className="grid gap-4 lg:grid-cols-2"><LoadingCard lines={3} /></LoadingRows>
      ) : sets.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-[13px] text-[var(--muted-foreground)]">
          <ClipboardList size={16} className="mr-2" aria-hidden />
          {t("No practice sets yet.")}
        </div>
      ) : (
        // Prototype practice-sets.html 我出的练习: a card per set — face, serif
        // title, its rules, published or draft, how many answered, edit and scores.
        <ul className="grid gap-4 lg:grid-cols-2">
          {sets.map((set) => {
            const published = set.status === "published";
            return (
              <li key={set.id} data-testid="my-set-card" className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5">
                <div className="flex items-start gap-3">
                  <TutorFace kind={faceForKey(`practice_set:${set.id}`)} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[18px] font-semibold leading-snug text-[var(--foreground)]">{set.title}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
                      {`${set.attempts_limit ? t("At most {{count}} attempts", { count: set.attempts_limit }) : t("Unlimited attempts")} · ${
                        set.score_mode === "first" ? t("Score counts: first attempt") : t("Score counts: best attempt")}`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium ${published
                    ? "bg-success-surface text-success-foreground" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                    {t(statusLabel[set.status])}
                  </span>
                </div>
                {published ? (
                  <p className="flex items-baseline gap-2 text-[13px] text-[var(--muted-foreground)]">
                    <span className="text-[28px] font-semibold leading-none text-[var(--foreground)]">{set.submitted_students ?? 0}</span>
                    {t("learners answered it")}
                  </p>
                ) : (
                  <p className="text-[13px] text-[var(--muted-foreground)]">{t("Not published yet; only you can see it.")}</p>
                )}
                <div className="mt-auto flex items-center gap-3">
                  <button type="button" className={actionClass} onClick={() => setSelected(set.id)}>{t("Edit")}</button>
                  {published && (
                    <Link href={`/practice-sets/results?set=${encodeURIComponent(set.id)}`} className={actionClass}>{t("Scores")}</Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {isAdmin && <WithdrawSection />}
    </div>
  );
}

/** Administrators withdraw other people's published sets; they never edit them (D10). */
function WithdrawSection() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<(PracticeSetSummary & { owner: string })[] | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    listWithdrawable()
      .then(setSets)
      .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
  }, [t]);
  useEffect(refresh, [refresh]);

  if (!sets?.length && !error) return null;
  return (
    <section className="space-y-2 border-t border-[var(--border)] pt-3">
      <h2 className="text-[12px] font-medium text-[var(--muted-foreground)]">{t("Published by others")}</h2>
      {error && <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>}
      <ul className="space-y-1">
        {(sets ?? []).map((set) => (
          <li key={set.id} className="flex items-center gap-2 rounded-sm px-3 py-2 text-[13px]">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[var(--foreground)]">{set.title}</span>
              <span className="text-[12px] text-[var(--muted-foreground)]">{set.owner}</span>
            </span>
            <button
              type="button"
              className={actionClass}
              onClick={() => {
                if (!window.confirm(t("Withdraw this practice set? Learners will no longer see it."))) return;
                archiveSet(set.id)
                  .then(refresh)
                  .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
              }}
            >
              {t("Withdraw")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The sets one joined from the market, to answer. */
function JoinedView({ initialSet }: { initialSet: string | null }) {
  const { t } = useTranslation();
  const [sets, setSets] = useState<AssignedSet[] | null>(null);
  // ``?set=`` opens one directly (a notification, or the market's "Continue studying").
  const [selected, setSelected] = useState<string | null>(initialSet);
  const [error, setError] = useState("");
  // Spec 2026-11-11 §2: read again on coming back from answering a set.
  const [visits, setVisits] = useState(0);
  const finishedUnreviewed = useFinishedUnreviewed(visits);
  const [historyOf, setHistoryOf] = useState<AssignedSet | null>(null);

  const refresh = useCallback(() => {
    listAssigned()
      .then(setSets)
      .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
  }, [t]);
  useEffect(refresh, [refresh]);

  if (selected) {
    return (
      <div className="space-y-3">
        <button type="button" className={actionClass} onClick={() => { setSelected(null); setVisits((n) => n + 1); refresh(); }}>
          {t("Back to practice sets")}
        </button>
        <TakeSet setId={selected} />
      </div>
    );
  }
  if (error) return <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>;
  if (sets === null) return <LoadingRows className="grid gap-4 lg:grid-cols-2"><LoadingCard lines={3} /></LoadingRows>;
  if (sets.length === 0) {
    // Polish batch §4: an empty list leads to the market.
    return (
      <div className="space-y-2 rounded-lg border border-dashed border-[var(--border)] p-6 text-center" data-testid="joined-sets-empty">
        <p className="text-[13px] text-[var(--muted-foreground)]">
          {t("Practice sets you join from the learning market appear here.")}
        </p>
        <Link href="/market?kind=practice_set" className={primaryClass}>{t("Find practice sets in the market")}</Link>
      </div>
    );
  }
  return (
    // Prototype practice-sets.html: a card per set — face, serif title, its rules
    // as tags, the best score set large, then the way in and attempts left.
    <>
    {historyOf && <AttemptHistory set={historyOf} onClose={() => setHistoryOf(null)} />}
    <ul className="grid gap-4 lg:grid-cols-2">
      {sets.map((set) => {
        const left = set.attempts_limit ? Math.max(0, set.attempts_limit - set.submissions) : null;
        return (
        <li key={set.id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5">
          <div className="flex items-start gap-3">
            <TutorFace kind={faceForKey(`practice_set:${set.id}`)} size={40} />
            <div className="min-w-0">
              <p className="truncate text-[18px] font-semibold leading-snug text-[var(--foreground)]">{set.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
                <SourceBadge provenance={set.provenance ?? { kind: "shared", name: set.teacher }} />
                {(set.unavailable || set.unlisted) && <WithdrawnBadge unavailable={set.unavailable} />}
                {!set.unavailable && finishedUnreviewed("practice_set", set.id) && <ReviewItLink kind="practice_set" id={set.id} />}
              </p>
            </div>
          </div>
          <p className="flex flex-wrap gap-1.5 text-[12px] text-[var(--muted-foreground)]">
            {set.question_count ? (
              <span className="rounded-full border border-[var(--border)] px-2 py-0.5">{t("{{count}} questions", { count: set.question_count })}</span>
            ) : null}
            <span className="rounded-full border border-[var(--border)] px-2 py-0.5">
              {set.attempts_limit ? t("At most {{count}} attempts", { count: set.attempts_limit }) : t("Unlimited attempts")}
            </span>
            <span className="rounded-full border border-[var(--border)] px-2 py-0.5">
              {set.score_mode === "first" ? t("Score counts: first attempt") : t("Score counts: best attempt")}
            </span>
          </p>
          {set.submissions === 0 ? (
            <p className="text-[13px] text-[var(--muted-foreground)]">{t("Not answered yet")}</p>
          ) : set.best_score === null ? (
            <p className="text-[13px] text-[var(--muted-foreground)]">{t("Submitted")}</p>
          ) : (
            <p className="flex items-baseline gap-2 text-[13px] text-[var(--muted-foreground)]">
              {t("Best score")}
              <span data-testid="set-best-score" className="text-[28px] font-semibold leading-none text-[var(--foreground)]">
                {set.best_score} / {set.max_score}
              </span>
            </p>
          )}
          {set.unavailable ? (
            // Polish batch §1: kept with why; one's results stay readable, nothing to answer.
            <>
              <p className="text-[12px] text-[var(--muted-foreground)]" data-testid="set-unavailable">
                {withdrawnText(set.unavailable, t)}
              </p>
              {set.submissions > 0 && (
                <button type="button" className={actionClass} onClick={() => setSelected(set.id)}>
                  {t("View my results")}
                </button>
              )}
            </>
          ) : (
            <div className="mt-auto flex items-center gap-3">
              <button type="button" className={primaryClass} onClick={() => setSelected(set.id)}>
                {set.submissions > 0 ? t("Answer again") : t("Start")}
              </button>
              {set.submissions > 0 && (
                <button type="button" className={actionClass} onClick={() => setHistoryOf(set)}>
                  {t("Answer history")}
                </button>
              )}
              {left !== null && (
                <span className="ml-auto text-[12px] text-[var(--muted-foreground)]">{t("{{count}} attempts left", { count: left })}</span>
              )}
            </div>
          )}
        </li>
        );
      })}
    </ul>
    </>
  );
}
