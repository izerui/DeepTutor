"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  MessageCircleQuestion,
  Route,
  Target,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { learningSurface } from "@/components/learning/surfaces";
import { DESTINATIONS } from "@/components/layout/nav-model";
import type { LearningActivity, LearningSources } from "@/lib/learning-dashboard";
import { learningTodos } from "@/lib/learning-dashboard";
import { bookRoute, LEARNING_HUB, MASTERY_HOME, practiceRoute, READING_MATERIALS } from "@/lib/learning-routes";
import { MASTERY_OPENING_SCOPE, masteryOpeningMessage, masterySessionRoute } from "@/lib/mastery-mode";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { MASTERY_GOAL_SCOPE } from "@/lib/mastery-goal";
import type { PracticeSummary } from "@/lib/practice-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { listSessions, type SessionSummary } from "@/lib/session-api";
import type { AssignedTask } from "@/lib/tasks-api";
import { getMyAiUsage, type AiUsage } from "@/lib/workbench-api";
import { navigateTask, scopedUrl } from "@/lib/workspace-scope";
import { notify } from "@/lib/notifications";
import { localDay } from "@/lib/study-time";
import { createTaskCard, updateTaskCard, type TaskCard } from "@/lib/task-board-api";
import { useTaskBoard } from "@/lib/task-board-store";
import { Button } from "@/shared/ui/Button";
import { Panel } from "@/shared/ui/Panel";
import Tooltip from "@/shared/ui/Tooltip";

const primaryLink =
  "dt-action inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-[var(--primary)] px-4 text-[14px] font-medium text-[var(--primary-foreground)] shadow-[var(--shadow-control)] hover:bg-[var(--primary-hover)]";
const outlineLink =
  "dt-action inline-flex h-10 items-center justify-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-4 text-[14px] font-medium shadow-[var(--shadow-control)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]";
const rowButton =
  "inline-flex shrink-0 h-[30px] items-center justify-center whitespace-nowrap rounded-tag border px-2.5 text-[13px] font-medium shadow-[var(--shadow-control)]";

/* ── Continue ───────────────────────────────────────────────────────────── */

/** "Pick up where you left off": the newest thing in progress and one button back into it. */
export function DeskResume({ activity }: { activity: LearningActivity | null }) {
  const { t } = useTranslation();
  const surface = activity ? learningSurface(activity.kind) : null;
  const percent = activity?.progress ? Math.round(activity.progress * 100) : 0;
  if (!activity || !surface) return null;
  return (
    <Panel
      headingId="desk-resume-title"
      data-testid="desk-resume"
      title={t("Pick up where you left off")}
      action={<Link href={LEARNING_HUB} prefetch={false} className="dt-link">{t("Everything I am learning")}</Link>}
    >
      <p className="text-[12px] text-[var(--muted-foreground)]">
        {t(surface.title)}
        {activity.workspaceName ? ` · ${activity.workspaceName}` : ""}
      </p>
      <p className="mt-1.5 break-words text-[17px] font-semibold leading-snug">{activity.title}</p>
      <div aria-hidden="true" className="mb-1.5 mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
        <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-[12px] text-[var(--muted-foreground)]">{percent ? t("{{percent}}% done", { percent }) : t("Just started")}</p>
      <Link href={activity.href} prefetch={false} className={`${primaryLink} mt-3.5 w-full`}>{t("Continue learning")}</Link>
    </Panel>
  );
}

/** How much AI is left today; nothing without a limit. */
export function DeskUsage() {
  const { t } = useTranslation();
  const [usage, setUsage] = useState<AiUsage | null>(null);
  useEffect(() => {
    getMyAiUsage().then(setUsage).catch(() => setUsage(null));
  }, []);
  if (!usage?.limit || usage.remaining_percent == null) return null;
  const used = Math.min(100, Math.max(0, 100 - usage.remaining_percent));
  return (
    <Panel title={t("Today's AI use")} headingId="desk-usage-title" data-testid="ai-usage">
      <p className="text-[28px] font-semibold leading-tight tracking-[-0.025em]">{used}%</p>
      <div aria-hidden="true" className="my-2 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
        <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${used}%` }} />
      </div>
      <p className={`text-[13px] ${usage.remaining_percent < 20 ? "text-[var(--warning)]" : "text-[var(--muted-foreground)]"}`}>
        {usage.remaining_percent === 0
          ? t("Today's AI usage is used up. Come back tomorrow.")
          : t("AI left today: {{percent}}%", { percent: usage.remaining_percent })}
      </p>
    </Panel>
  );
}

/** The last few conversations with the tutor. */
export function DeskChats() {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState<SessionSummary[]>([]);
  useEffect(() => {
    let alive = true;
    listSessions(4, 0).then((next) => alive && setRows(next.slice(0, 4))).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  if (!rows.length) return null;
  return (
    <Panel title={t("Recently asked")} headingId="desk-chats-title"
      action={<Link href={DESTINATIONS.chat.href} prefetch={false} className="dt-link">{t("All conversations")}</Link>}>
      <ul className="divide-y divide-[var(--border-soft)]">
        {rows.map((row) => (
          <li key={row.session_id}>
            <Link href={`/chat/${encodeURIComponent(row.session_id)}`} prefetch={false} className="group block py-2.5 first:pt-0">
              <span className="block truncate text-[14px] font-medium group-hover:text-[var(--primary)]">{row.title || t("New Chat")}</span>
              <span className="block text-[12px] text-[var(--muted-foreground)]">{formatRelativeTime(row.updated_at, i18n.language)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ── Start something new ────────────────────────────────────────────────── */

type Intent = "topic" | "question" | "material";

const INTENTS: Record<Intent, { icon: LucideIcon; label: string; placeholder: string; action: string; examples: string[] }> = {
  topic: {
    icon: Target,
    label: "Learn a topic",
    placeholder: "What do you want to learn? For example, linear algebra from scratch",
    action: "Start learning",
    examples: ["Linear algebra from scratch", "Implicit differentiation", "Long English sentences"],
  },
  question: {
    icon: MessageCircleQuestion,
    label: "Ask a question",
    placeholder: "Write down what you did not understand…",
    action: "Ask the tutor",
    examples: ["Explain this concept to me step by step", "Quiz me on what I learned today", "Help me plan this week's study"],
  },
  material: {
    icon: FileText,
    label: "Read material",
    placeholder: "",
    action: "Add material",
    examples: [],
  },
};

/**
 * One box, three ways to begin. A topic becomes a learning path (the new-goal
 * dialog opens with it filled in), a question opens in Chat ready to send,
 * material goes to the library's upload. Each keeps its own draft while the
 * learner switches between them. It is the page's one solid button only when
 * there is nothing to continue.
 */
export function DeskStart({ heading }: { heading: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const llm = useCapabilityAccess().has("llm");
  const [intent, setIntent] = useState<Intent>("topic");
  const [drafts, setDrafts] = useState<Record<Intent, string>>({ topic: "", question: "", material: "" });
  const [opening, startOpening] = useTransition();
  const spec = INTENTS[intent];
  const text = drafts[intent];

  const go = (href: string) => startOpening(() => navigateTask(href, router.push));
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!llm || opening) return;
    if (intent === "material") return go(`${READING_MATERIALS}?create=1`);
    const value = text.trim();
    if (!value) return;
    if (intent === "topic") {
      setPendingPrompt(value, MASTERY_GOAL_SCOPE);
      go(`${MASTERY_HOME}?create=1`);
    } else {
      setPendingPrompt(value, "chat");
      go("/chat");
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <Panel
      headingId="desk-start"
      data-testid="desk-start"
      title={t(heading ? "Start something new" : "What would you like to learn first?")}
      action={
        <div role="tablist" aria-label={t("Start something new") as string} className="dt-segment inline-flex gap-0.5 rounded-sm bg-muted p-[3px]">
          {(Object.keys(INTENTS) as Intent[]).map((key) => {
            const Icon = INTENTS[key].icon;
            return (
              <button key={key} type="button" role="tab" aria-selected={intent === key} onClick={() => setIntent(key)}
                className={`inline-flex min-h-[30px] items-center gap-1.5 whitespace-nowrap px-2.5 text-[13px] font-medium transition-colors ${intent === key ? "text-foreground" : "text-[var(--muted-foreground)]"}`}>
                <Icon size={14} strokeWidth={1.8} aria-hidden="true" className="max-sm:hidden" />
                {t(INTENTS[key].label)}
              </button>
            );
          })}
        </div>
      }
    >
      <form onSubmit={submit}>
        {intent === "material" ? (
          <p className="min-h-11 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {t("Bring a PDF, a web page or a lecture, then read it with the tutor beside you.")}
          </p>
        ) : (
          <textarea
            aria-label={t(spec.label) as string}
            rows={2}
            disabled={!llm}
            value={text}
            onChange={(event) => setDrafts((previous) => ({ ...previous, [intent]: event.target.value }))}
            onKeyDown={onKeyDown}
            placeholder={t(spec.placeholder) as string}
            className="block w-full resize-none rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-[14px] leading-relaxed shadow-[var(--shadow-control)] placeholder:text-[var(--muted-foreground)] disabled:cursor-not-allowed"
          />
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {llm ? spec.examples.map((key) => (
            <button key={key} type="button" onClick={() => setDrafts((previous) => ({ ...previous, [intent]: t(key) as string }))}
              className="h-[30px] rounded-tag border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-2.5 text-[13px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-hover)]">
              {t(key)}
            </button>
          )) : (
            <p className="text-[13px] text-[var(--muted-foreground)]">
              {t("This part uses AI, which is not on for your account yet. Ask your administrator to turn it on; it opens as soon as they do.")}
            </p>
          )}
          <button type="submit" disabled={!llm || opening || (intent !== "material" && !text.trim())} className={`${heading ? outlineLink : primaryLink} ml-auto`}>
            {t(spec.action)}
          </button>
        </div>
      </form>
    </Panel>
  );
}

/* ── Today ──────────────────────────────────────────────────────────────── */

interface TodayRow {
  key: string;
  icon: LucideIcon;
  tone: "warn" | "bad" | "plain";
  title: string;
  detail: string;
  action: string;
  href?: string;
  onOpen?: () => void;
}

const TONE: Record<TodayRow["tone"], string> = {
  warn: "text-[var(--warning)]",
  bad: "text-[var(--destructive)]",
  plain: "text-[var(--muted-foreground)]",
};

/**
 * What is due today, in the order the subject page recommends: reviews,
 * questions still wrong, paths with due knowledge points, lessons from joined
 * courses, then books waiting on the learner; below them what the learner
 * added. Sources that failed are skipped, never faked. The first group is done
 * by doing it; the learner's own things are ticked off by hand.
 */
export function DeskToday({
  sources,
  practice,
  assigned,
  loading = false,
  onOpenTask,
}: {
  sources: LearningSources;
  practice: PracticeSummary | null;
  assigned: AssignedTask[];
  loading?: boolean;
  onOpenTask: (task: AssignedTask) => void;
}) {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const list: TodayRow[] = [];
    const due = practice?.due ?? 0;
    const wrong = practice?.open_mistakes ?? 0;
    if (due > 0) list.push({ key: "due", icon: Clock, tone: "warn", title: t("{{count}} reviews due", { count: due }), detail: t("Mistake book"), action: t("Review"), href: practiceRoute(undefined, "") });
    if (wrong > 0) list.push({ key: "wrong", icon: Flag, tone: "bad", title: t("{{count}} questions still wrong", { count: wrong }), detail: t("Mistake book"), action: t("Go through them"), href: practiceRoute(new URLSearchParams({ tab: "mistakes" }), "") });
    const todos = learningTodos(sources);
    for (const topic of todos.reviews.slice(0, 3)) {
      const dueReviews = topic.reviews.filter((review) => review.due);
      const workspace = topic.content_workspace_id || "";
      list.push({
        key: `review:${workspace}:${topic.path_id}`,
        icon: Route,
        tone: "plain",
        title: topic.name || topic.metadata.goal,
        detail: `${t("Mastery Path")} · ${t("{{count}} reviews due", { count: dueReviews.length })}`,
        action: t("Review"),
        href: scopedUrl(masterySessionRoute(topic.path_id, "review", "", workspace), workspace),
        onOpen: () =>
          setPendingPrompt(
            masteryOpeningMessage("review", t, { dueTitles: dueReviews.slice(0, 5).map((review) => review.knowledge_point_name) }),
            MASTERY_OPENING_SCOPE,
          ),
      });
    }
    for (const task of assigned.filter((row) => row.state !== "completed" && row.state !== "closed").slice(0, 3)) {
      list.push({ key: `task:${task.key}`, icon: GraduationCap, tone: "plain", title: task.title, detail: t("From my courses"), action: t("Open"), onOpen: () => onOpenTask(task) });
    }
    for (const book of todos.books.filter((row) => row.status === "paused").slice(0, 2)) {
      list.push({
        key: `book:${book.content_workspace_id || ""}:${book.id}`,
        icon: BookOpen,
        tone: "plain",
        title: book.title,
        detail: `${t("Books")} · ${t("Paused")}`,
        action: t("Open"),
        href: scopedUrl(bookRoute(book.id, null, ""), book.content_workspace_id || ""),
      });
    }
    return list;
  }, [assigned, onOpenTask, practice, sources, t]);
  const own = useOwnTodos();
  const open = rows.length + own.filter((card) => card.status !== "done").length;
  const finished = own.length - own.filter((card) => card.status !== "done").length;

  return (
    <Panel
      flush
      headingId="desk-today"
      data-testid="home-today"
      title={t("Today's list")}
      note={[open ? t("{{count}} to do", { count: open }) : "", finished ? t("{{count}} done", { count: finished }) : ""].filter(Boolean).join(" · ") || undefined}
      action={<Link href={DESTINATIONS.calendar.href} prefetch={false} className="dt-link">{t("See it in the calendar")}</Link>}
    >
      {loading ? (
        <div aria-busy="true" className="space-y-4 px-5 pb-5 pt-4">
          {[56, 42, 48].map((width) => <span key={width} className="dt-sk block h-3" style={{ width: `${width}%` }} />)}
        </div>
      ) : rows.length + own.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-5 py-10 text-center">
          <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--success-surface)] text-[var(--success)]"><Check size={20} strokeWidth={2} aria-hidden="true" /></span>
          <p className="text-[15px] font-semibold">{t("Nothing is due today.")}</p>
          <p className="text-[14px] text-[var(--muted-foreground)]">{t("Continue what you were learning, or start something new below.")}</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
          {rows.map((row, index) => (
            <li key={row.key}>
              <TodayLink row={row}>
                <row.icon size={16} strokeWidth={1.8} aria-hidden="true" className={`shrink-0 ${TONE[row.tone]}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{row.title}</span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{row.detail}</span>
                </span>
                <span className={`${rowButton} ${index === 0 ? "border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] group-hover:bg-[var(--primary-hover)]" : "border-[var(--border)] bg-[var(--card)] group-hover:border-[var(--border-hover)]"}`}>
                  {row.action}
                </span>
              </TodayLink>
            </li>
          ))}
          {own.map((card) => <OwnTodo key={card.id} card={card} />)}
        </ul>
      )}
      {loading ? null : <AddTodo />}
    </Panel>
  );
}

/** The learner's own to-dos for today, kept on the task board: due by now, or ticked off today. */
function useOwnTodos(): TaskCard[] {
  const { board } = useTaskBoard();
  return useMemo(() => {
    const today = localDay();
    return (board?.cards ?? [])
      .filter((card) => !card.archived && card.due_date && card.due_date <= today)
      .filter((card) => card.status !== "done" || localDay(new Date(card.updated_at)) === today)
      .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || a.created_at.localeCompare(b.created_at));
  }, [board]);
}

function OwnTodo({ card }: { card: TaskCard }) {
  const { t, i18n } = useTranslation();
  const done = card.status === "done";
  const failed = () => notify(t("This was not saved. Try again."), { tone: "error" });
  const save = (changes: Parameters<typeof updateTaskCard>[1]) => updateTaskCard(card.id, changes);
  const toggle = () => {
    save({ status: done ? "todo" : "done" }).then(() => {
      if (!done) notify(t("“{{title}}” is done", { title: card.title }), { tone: "success", action: { label: t("Undo"), run: () => void save({ status: card.status }).catch(failed) } });
    }).catch(failed);
  };
  const remove = () => {
    save({ archived: true }).then(() => {
      notify(t("“{{title}}” is off the list", { title: card.title }), { action: { label: t("Undo"), run: () => void save({ archived: false }).catch(failed) } });
    }).catch(failed);
  };
  const late = !done && card.due_date && card.due_date < localDay()
    ? t("Left over from {{date}}", { date: new Intl.DateTimeFormat(i18n.language || undefined, { month: "long", day: "numeric" }).format(new Date(`${card.due_date}T12:00:00`)) })
    : t("Added by you");
  return (
    <li className="group flex min-h-[52px] items-center gap-3 px-5 py-2 max-sm:px-4" data-testid="own-todo">
      <Tooltip label={t(done ? "Mark as not done" : "Mark as done") as string}>
        <button type="button" onClick={toggle} aria-pressed={done} aria-label={`${t(done ? "Mark as not done" : "Mark as done")}: ${card.title}`}
          className={`dt-tick grid h-[22px] w-[22px] -mx-[3px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${done ? "border-[var(--success)] bg-[var(--success)] text-[var(--card)]" : "border-[var(--border-hover)] bg-[var(--card)] text-transparent hover:border-[var(--success)] hover:text-[var(--success)]"}`}>
          <Check size={12} strokeWidth={2.6} aria-hidden="true" />
        </button>
      </Tooltip>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] ${done ? "text-[var(--muted-foreground)] line-through" : "font-medium"}`}>{card.title}</span>
        <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{late}</span>
      </span>
      <Tooltip label={t("Take off the list") as string}>
        <button type="button" onClick={remove} aria-label={`${t("Take off the list")}: ${card.title}`}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-sm text-[var(--muted-foreground)] opacity-0 transition-opacity hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <X size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </Tooltip>
    </li>
  );
}

function AddTodo() {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const add = (event: FormEvent) => {
    event.preventDefault();
    const title = text.trim();
    if (!title) {
      input.current?.focus();
      return;
    }
    setSaving(true);
    createTaskCard(title, { due_date: localDay() })
      .then(() => setText(""))
      .catch(() => notify(t("This was not saved. Try again."), { tone: "error" }))
      .finally(() => setSaving(false));
  };
  return (
    <form onSubmit={add} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--border-soft)] bg-[var(--surface-subtle)] px-5 py-2.5 max-sm:px-4">
      <label htmlFor="desk-add" className="text-[13px] text-[var(--muted-foreground)]">{t("Add something of your own")}</label>
      <span className="flex min-w-[240px] max-w-[440px] flex-1 gap-2">
        <input id="desk-add" ref={input} value={text} maxLength={160} onChange={(event) => setText(event.target.value)}
          placeholder={t("For example: go over question 3 of the past paper") as string}
          className="h-[34px] min-w-0 flex-1 rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px]" />
        <Button type="submit" variant="secondary" size="sm" className="h-[34px]" disabled={saving}>{t("Add to today")}</Button>
      </span>
    </form>
  );
}

/** The whole row opens it; the button at its end says what will happen. */
function TodayLink({ row, children }: { row: TodayRow; children: ReactNode }) {
  const shape = "group flex min-h-[52px] w-full items-center gap-3 px-5 py-2 text-left transition-colors hover:bg-[var(--surface-hover)] max-sm:px-4";
  return row.href ? (
    <Link href={row.href} prefetch={false} onClick={row.onOpen} className={shape}>{children}</Link>
  ) : (
    <button type="button" onClick={row.onOpen} className={shape}>{children}</button>
  );
}
