"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  MessageCircleQuestion,
  Play,
  Route,
  Target,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { learningSurface } from "@/components/learning/surfaces";
import { DESTINATIONS } from "@/components/layout/nav-model";
import { useVisibleWays } from "@/components/layout/shell-state";
import { PAGE_SECTION_TITLE_CLASS } from "@/components/layout/FeaturePage";
import type { LearningActivity, LearningSources } from "@/lib/learning-dashboard";
import { learningTodos } from "@/lib/learning-dashboard";
import { bookRoute, LEARNING_HUB, MASTERY_HOME, practiceRoute, READING_HOME, READING_MATERIALS } from "@/lib/learning-routes";
import { MASTERY_OPENING_SCOPE, masteryOpeningMessage, masterySessionRoute } from "@/lib/mastery-mode";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { MASTERY_GOAL_SCOPE } from "@/lib/mastery-goal";
import type { PracticeSummary } from "@/lib/practice-api";
import type { AssignedTask } from "@/lib/tasks-api";
import { assetPath, navigateTask, scopedUrl } from "@/lib/workspace-scope";


const primaryLink =
  "dt-action inline-flex min-h-10 items-center justify-center gap-2 rounded-sm bg-[var(--action)] px-4 text-[14px] font-medium text-[var(--action-foreground)] hover:bg-[var(--action-hover)]";

/* ── Resume ─────────────────────────────────────────────────────────────── */

/**
 * "Pick up where you left off": the newest thing in progress, its place and
 * one button back into it (spec §2: the only button allowed to skip levels,
 * so it names its target). First visits get the question instead.
 */
export function DeskResume({ activity }: { activity: LearningActivity | null }) {
  const { t } = useTranslation();
  const surface = activity ? learningSurface(activity.kind) : null;
  const percent = activity?.progress ? Math.round(activity.progress * 100) : 0;
  return (
    <section aria-labelledby="desk-title" data-testid="desk-resume" className="dt-desk-hero relative isolate overflow-hidden border-b border-[var(--border-soft)] pb-8">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative art, sized by CSS */}
      <img src={assetPath("/illustrations/summit.webp")} alt="" aria-hidden="true" className="dt-desk-art" />
      <div className="relative max-w-[640px]">
        {activity && surface ? (
          <>
            <p className="flex flex-wrap items-center gap-1.5 text-[14px] font-semibold text-[var(--action)]">
              {t("Pick up where you left off")}
              <span aria-hidden="true">/</span>
              {t(surface.title)}
              {activity.workspaceName ? <span className="font-normal text-[var(--muted-foreground)]">· {activity.workspaceName}</span> : null}
            </p>
            <h1 id="desk-title" className="mt-2 break-words font-serif text-[28px] font-bold leading-tight text-[var(--foreground)] md:text-[32px]">
              {activity.title}
            </h1>
            {percent > 0 ? (
              <div className="mt-3 flex max-w-[360px] items-center gap-3 text-[12px] text-[var(--muted-foreground)]">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]">
                  <span className="block h-full rounded-full bg-[var(--action)]" style={{ width: `${percent}%` }} />
                </span>
                {t("{{percent}}% done", { percent })}
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link href={activity.href} prefetch={false} className={primaryLink}>
                <Play size={15} aria-hidden="true" />
                {t("Continue learning")}
              </Link>
              <Link href={LEARNING_HUB} prefetch={false} className="inline-flex items-center gap-1 text-[14px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                {t("Everything I am learning")}
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 id="desk-title" className="font-serif text-[30px] font-bold leading-tight text-[var(--foreground)] md:text-[36px]">
              {t("What would you like to learn first?")}
            </h1>
            <p className="mt-2 text-[14px] text-[var(--muted-foreground)]">
              {t("Name a topic, ask a question, or bring something to read. Each starts in the right place.")}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

/* ── Ways to learn (phone) ──────────────────────────────────────────────── */

/** The rail's "ways to learn", on the desk's first screen where the rail is a drawer (phones). */
export function DeskWays() {
  const { t } = useTranslation();
  const ways = useVisibleWays();
  if (!ways.length) return null;
  return (
    <nav aria-label={t("Ways to learn") as string} className="grid grid-cols-4 gap-1 border-b border-[var(--border-soft)] py-3 md:hidden">
      {ways.map((key) => {
        const entry = DESTINATIONS[key];
        const Icon = entry.icon;
        return (
          <Link key={key} href={entry.href} prefetch={false} className="dt-nav-item flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-sm text-center text-[12px] font-medium">
            <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
            <span className="leading-tight">{t(entry.label)}</span>
          </Link>
        );
      })}
    </nav>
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
 * One box, three ways to begin (spec §5 A). A topic becomes a mastery goal
 * (the new-goal dialog opens with it filled in), a question opens in Chat
 * ready to send, material goes to the reading library's upload. Each intent
 * keeps its own draft while the learner switches between them.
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
    <section aria-labelledby="desk-start" data-testid="desk-start" className="min-w-0">
      <h2 id="desk-start" className={heading ? `${PAGE_SECTION_TITLE_CLASS} mb-4` : "sr-only"}>{t("Start something new")}</h2>
      <div role="tablist" aria-label={t("Start something new") as string} className="mb-3 flex flex-wrap gap-x-6 gap-y-1">
        {(Object.keys(INTENTS) as Intent[]).map((key) => {
          const Icon = INTENTS[key].icon;
          const selected = key === intent;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setIntent(key)}
              className={`flex min-h-9 items-center gap-1.5 border-b-2 text-[14px] font-medium transition-colors ${
                selected ? "border-[var(--action)] text-[var(--action)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              {t(INTENTS[key].label)}
            </button>
          );
        })}
      </div>
      <form
        onSubmit={submit}
        className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 pb-3 pt-3.5 shadow-[var(--shadow-control)] transition-colors focus-within:border-[var(--action)]"
      >
        {intent === "material" ? (
          <p className="min-h-[52px] text-[14px] leading-relaxed text-[var(--muted-foreground)]">
            {t("Upload a PDF, an EPUB, a web page or a video, then read it with the tutor beside you.")}
          </p>
        ) : (
          <textarea
            rows={2}
            value={text}
            disabled={!llm}
            onChange={(event) => setDrafts((previous) => ({ ...previous, [intent]: event.target.value }))}
            onKeyDown={onKeyDown}
            placeholder={t(spec.placeholder) as string}
            aria-label={t(spec.label) as string}
            className="block min-h-[52px] w-full resize-none bg-transparent text-[16px] leading-relaxed text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
          />
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {intent === "material" ? (
            <Link href={READING_HOME} prefetch={false} className="inline-flex min-h-9 items-center gap-1 rounded-sm px-2 text-[14px] text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]">
              <BookOpen size={15} aria-hidden="true" />
              {t("Open my library")}
            </Link>
          ) : null}
          <button
            type="submit"
            disabled={!llm || opening || (intent !== "material" && !text.trim())}
            aria-busy={opening || undefined}
            className={`${primaryLink} ml-auto disabled:cursor-not-allowed`}
          >
            {intent === "material" ? <Upload size={15} aria-hidden="true" /> : null}
            {t(spec.action)}
            {intent === "material" ? null : <ChevronRight size={15} aria-hidden="true" />}
          </button>
        </div>
      </form>
      {!llm ? (
        <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">{t("This part uses AI, which is not on for your account yet. Ask your administrator to turn it on; it opens as soon as they do.")}</p>
      ) : spec.examples.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {spec.examples.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setDrafts((previous) => ({ ...previous, [intent]: t(key) as string }))}
              className="dt-tag min-h-8 bg-[var(--muted)] px-2.5 text-[12px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--action-surface)] hover:text-[var(--action)]"
            >
              {t(key)}
            </button>
          ))}
        </div>
      ) : null}
    </section>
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
  warn: "text-[var(--warning-foreground)]",
  bad: "text-[var(--destructive)]",
  plain: "text-[var(--action)]",
};

/**
 * What is due today, in the order the subject page recommends: reviews,
 * questions still wrong, paths with due knowledge points, lessons from joined
 * courses, then books waiting on the learner. Sources that failed are skipped,
 * never faked.
 */
export function DeskToday({
  sources,
  practice,
  assigned,
  onOpenTask,
}: {
  sources: LearningSources;
  practice: PracticeSummary | null;
  assigned: AssignedTask[];
  onOpenTask: (task: AssignedTask) => void;
}) {
  const { t, i18n } = useTranslation();
  const rows: TodayRow[] = [];
  const practiceHref = practiceRoute(undefined, "");
  const due = practice?.due ?? 0;
  const wrong = practice?.open_mistakes ?? 0;
  if (due > 0) rows.push({ key: "due", icon: Clock, tone: "warn", title: t("{{count}} reviews due", { count: due }), detail: t("Practice"), action: t("Review"), href: practiceHref });
  if (wrong > 0) rows.push({ key: "wrong", icon: Flag, tone: "bad", title: t("{{count}} questions still wrong", { count: wrong }), detail: t("Practice"), action: t("Correct"), href: practiceRoute(new URLSearchParams({ tab: "mistakes" }), "") });
  const todos = learningTodos(sources);
  for (const topic of todos.reviews.slice(0, 3)) {
    const dueReviews = topic.reviews.filter((review) => review.due);
    const workspace = topic.content_workspace_id || "";
    rows.push({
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
    rows.push({ key: `task:${task.key}`, icon: GraduationCap, tone: "plain", title: task.title, detail: t("From my courses"), action: t("Open"), onOpen: () => onOpenTask(task) });
  }
  for (const book of todos.books.filter((row) => row.status === "paused").slice(0, 2)) {
    rows.push({
      key: `book:${book.content_workspace_id || ""}:${book.id}`,
      icon: BookOpen,
      tone: "plain",
      title: book.title,
      detail: `${t("Books")} · ${t("Paused")}`,
      action: t("Open"),
      href: scopedUrl(bookRoute(book.id, null, ""), book.content_workspace_id || ""),
    });
  }
  const date = new Intl.DateTimeFormat(i18n.language || undefined, { month: "long", day: "numeric", weekday: "long" }).format(new Date());

  return (
    <section aria-labelledby="desk-today" data-testid="home-today" className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="desk-today" className={PAGE_SECTION_TITLE_CLASS}>{t("Today")}</h2>
        <Link href={DESTINATIONS.calendar.href} prefetch={false} className="text-[12px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">{date}</Link>
      </div>
      {rows.length === 0 ? (
        <p className="border-y border-[var(--border-soft)] py-6 text-center text-[14px] text-[var(--muted-foreground)]">
          {t("Nothing is due today.")}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)] border-b border-[var(--border-soft)]">
          {rows.map((row) => (
            <li key={row.key}>
              <TodayLink row={row}>
                <row.icon size={17} strokeWidth={1.8} aria-hidden="true" className={`shrink-0 ${TONE[row.tone]}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-[var(--foreground)]">{row.title}</span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{row.detail}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[14px] text-[var(--ink-secondary)]">
                  {row.action}
                  <ChevronRight size={14} aria-hidden="true" />
                </span>
              </TodayLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TodayLink({ row, children }: { row: TodayRow; children: ReactNode }) {
  const shape = "flex min-h-[60px] w-full items-center gap-3 px-1 text-left transition-colors hover:bg-[var(--surface-hover)]";
  return row.href ? (
    <Link href={row.href} prefetch={false} onClick={row.onOpen} className={shape}>{children}</Link>
  ) : (
    <button type="button" onClick={row.onOpen} className={shape}>{children}</button>
  );
}
