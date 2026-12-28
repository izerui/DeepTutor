"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { jobHref, jobsState, markJobsSeen, noJobs, onJobEnd, watchJobs, type Job } from "@/lib/jobs";
import { leaveTo } from "@/lib/leave-guard";
import { notify } from "@/lib/notifications";
import {
  listNotifications,
  markNotificationsRead,
  unreadNotifications,
  type AppNotification,
} from "@/lib/notifications-api";

const POLL_MS = 60_000;

type Translate = (key: string, values?: Record<string, unknown>) => string;

const TRANSFERRED: [string, string][] = [
  ["tasks", "{{count}} lessons"],
  ["courses", "{{count}} courses"],
  ["practice_sets", "{{count}} practice sets"],
  ["teacher_paths", "{{count}} Mastery Paths"],
  ["books", "{{count}} books"],
  ["knowledge_bases", "{{count}} knowledge bases"],
];

/** Batch 4 §3: one summary of everything a departing author handed over. */
function transferredText(p: Record<string, unknown>, t: Translate): string {
  const parts = TRANSFERRED.filter(([key]) => Number(p[key]) > 0).map(([key, label]) => t(label, { count: p[key] }));
  return p.from
    ? t("{{from}}'s content was handed over to you: {{items}}", { from: p.from, items: parts.join(", ") })
    : t("Content was handed over to you: {{items}}", { items: parts.join(", ") });
}

/** One line per notification, in the reader's language (the server stores no text). */
export function notificationText(item: AppNotification, t: Translate): string {
  const p = item.params;
  const title = String(p.title ?? "");
  switch (item.kind) {
    // Stored params keep the name ``teacher``: it is the author's name.
    case "task_published":
      return p.course
        ? t("{{author}} added a lesson to “{{title}}”", { author: p.teacher, title: String(p.course) })
        : t("{{author}} added the lesson “{{title}}”", { author: p.teacher, title });
    case "content_published":
      return p.content === "mastery_path"
        ? t("{{author}} published the Mastery Path “{{title}}”", { author: p.teacher, title })
        : t("{{author}} published the practice set “{{title}}”", { author: p.teacher, title });
    // Platform batch 3 §3: an announcement in a course or a Mastery Path one joined.
    case "content_announcement":
      return t("{{author}} posted an announcement in “{{title}}”", { author: p.teacher, title });
    case "course_published":
      return t("{{author}} published the course “{{title}}”", { author: p.teacher, title });
    case "material_withdrawn":
      // Batch 3 §6: the material was withdrawn, made private or deleted; count is all learners.
      return t("Material “{{material}}” cited by “{{title}}” is no longer available ({{count}} learners affected)", {
        material: p.material, title, count: p.count,
      });
    case "content_transferred":
      return transferredText(p, t);
    case "tasks_transferred":
      return t("{{count}} lessons were handed over to you", { count: p.count });
    // Platform batch 1 §2: the listing's way through review.
    case "listing_submitted":
      return t("“{{title}}” is waiting for review", { title });
    case "listing_approved":
      return t("“{{title}}” is in the market", { title });
    case "listing_rejected":
      return t("“{{title}}” was not approved: {{reason}}", { title, reason: p.reason });
    case "listing_taken_down":
      return t("“{{title}}” was taken out of the market: {{reason}}", { title, reason: p.reason });
    // Audit fix B §2: something one is in was taken down, taken out of the market or withdrawn.
    case "content_withdrawn":
      if (p.how === "taken_down") return t("“{{title}}” was taken down. Your learning records are kept.", { title });
      if (p.how === "unlisted") return t("“{{title}}” was taken out of the market. You can keep studying it.", { title });
      // Polish batch §3: its author's account was deleted; it went to an administrator.
      if (p.how === "author_deleted")
        return t("“{{title}}” was taken out of the market because its author left. You can keep studying it.", { title });
      return t("“{{title}}” is no longer available: its author withdrew it. Your learning records are kept.", { title });
    // Audit fix B §1: reports, for administrators and for whoever reported.
    case "report_submitted":
      return (item.count ?? 1) > 1
        ? t("{{count}} new reports about “{{title}}”", { title, count: item.count })
        : t("Someone reported “{{title}}”", { title });
    case "report_resolved":
      if (p.outcome === "taken_down") return t("You reported “{{title}}”: it was taken down. Thank you.", { title });
      if (p.outcome === "review_deleted") return t("The review of “{{title}}” you reported was removed. Thank you.", { title });
      return p.target === "review"
        ? t("The review of “{{title}}” you reported was checked and kept.", { title })
        : t("You reported “{{title}}”: it was checked and kept.", { title });
    // Polish batch §2: people joined one's item, at most one notification a day (counted).
    case "content_joined":
      return (item.count ?? 1) > 1
        ? t("{{count}} people joined “{{title}}” today", { title, count: item.count })
        : t("Someone joined “{{title}}”", { title });
    // Follow-ups §1: new reviews of one's item, at most one notification a day (counted).
    case "listing_reviewed":
      return (item.count ?? 1) > 1
        ? t("{{count}} new reviews of “{{title}}”", { title, count: item.count })
        : t("Someone reviewed “{{title}}”", { title });
    // Spec 2026-11-11 §6: the author answered one's review.
    case "review_replied":
      return t("The author replied to your review of “{{title}}”", { title });
    default:
      return item.kind;
  }
}

/** What came of a long job, in one line. */
export function jobText(job: Job, t: Translate): string {
  const title = job.title || t("Untitled");
  if (job.status === "done") {
    if (job.kind === "book") return t("The book “{{title}}” is written", { title });
    if (job.kind === "knowledge_base") return t("The knowledge base “{{title}}” is ready", { title });
    return t("“{{title}}” is imported", { title });
  }
  return job.status === "failed"
    ? t("“{{title}}” did not finish. Open it to try again.", { title })
    : t("“{{title}}” stopped halfway. Open it to go on.", { title });
}

function jobStep(job: Job, t: Translate): string {
  if (job.kind === "book") return job.total ? t("{{done}} of {{total}} pages written", { done: job.done, total: job.total }) : t("Writing the book");
  if (job.kind === "knowledge_base") return job.total ? t("{{done}} of {{total}} files read", { done: job.done, total: job.total }) : t("Reading the files");
  return t("Importing");
}

/** Work going on in the background: what it is, how far, and the way to it. */
function RunningJob({ job, onOpen }: { job: Job; onOpen: () => void }) {
  const { t } = useTranslation();
  const known = job.percent !== null;
  return (
    <li>
      <button type="button" onClick={onOpen} className="block w-full px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--surface-hover)]">
        <span className="flex items-baseline gap-2 text-[14px]">
          <span className="min-w-0 flex-1 truncate font-medium">{job.title || t("Untitled")}</span>
          {known ? <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">{job.percent}%</span> : null}
        </span>
        <span role="progressbar" aria-label={job.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={job.percent ?? undefined}
          className="my-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
          <span className={`dt-job-bar block h-full rounded-full bg-[var(--brand)] ${known ? "" : "dt-job-unknown"}`} style={{ width: known ? `${Math.max(2, job.percent ?? 0)}%` : "35%" }} />
        </span>
        <span className="text-[12px] text-[var(--muted-foreground)]">{jobStep(job, t)}</span>
      </button>
    </li>
  );
}

/**
 * In-app notifications (spec 2026-11-03 batch 1 §5): unread count, a list,
 * all read at once. Opening one goes where it points; that page checks access.
 */
export function NotificationBell({
  collapsed = false,
  placement,
}: {
  collapsed?: boolean;
  /** "below" opens the panel under the bell (top navigation bar). */
  placement?: "below";
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const { jobs, unseen } = useSyncExternalStore(watchJobs, jobsState, noJobs);
  const runningJobs = jobs.filter((job) => job.status === "running");
  const endedJobs = jobs.filter((job) => job.status !== "running");
  const waiting = unread + unseen.size;

  const openJob = useCallback((job: Job) => {
    setOpen(false);
    if (job.status !== "running") markJobsSeen([job.id]);
    leaveTo(jobHref(job), () => router.push(jobHref(job)));
  }, [router]);
  useEffect(() => onJobEnd((job) => {
    notify(jobText(job, t), {
      tone: job.status === "done" ? "success" : "error",
      action: { label: t("Take a look"), run: () => openJob(job) },
    });
  }), [openJob, t]);

  const refreshCount = useCallback(() => {
    unreadNotifications().then(setUnread).catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshCount();
    const timer = window.setInterval(refreshCount, POLL_MS);
    return () => window.clearInterval(timer);
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    listNotifications()
      .then((data) => {
        if (!alive) return;
        setItems(data.notifications);
        setUnread(data.unread);
      })
      .catch(() => alive && setItems([]));
    const close = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => {
      alive = false;
      document.removeEventListener("mousedown", close);
    };
  }, [open]);

  const openItem = (item: AppNotification) => {
    setOpen(false);
    if (!item.read) {
      markNotificationsRead([item.id]).then(setUnread).catch(() => undefined);
    }
    const { link } = item;
    if (link) leaveTo(link, () => router.push(link));
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={[
          waiting ? t("Notifications ({{count}} unread)", { count: waiting }) : t("Notifications"),
          runningJobs.length ? t("{{count}} jobs running", { count: runningJobs.length }) : "",
        ].filter(Boolean).join(", ")}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="dt-hit relative flex h-9 w-9 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
      >
        <Bell size={16} strokeWidth={1.8} aria-hidden="true" />
        {(waiting > 0 || runningJobs.length > 0) && (
          <span aria-hidden="true" className={`${runningJobs.length ? "dt-bell-busy " : ""}absolute right-[9px] top-2 h-[7px] w-[7px] rounded-full bg-[var(--primary)] ring-[1.5px] ring-[var(--background)]`} />
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t("Notifications")}
          className={`absolute z-50 w-[340px] max-w-[85vw] dt-popover-in rounded-md border border-[var(--border)] bg-[var(--popover)] shadow-[var(--shadow-raised)] ${
            placement === "below"
              ? "right-0 top-full mt-2"
              : collapsed
                ? "bottom-0 left-full ml-2"
                : "bottom-full left-0 mb-2"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-3.5 pb-2 pt-2.5">
            <span className="text-[14px] font-semibold">{t("Notifications")}</span>
            {waiting > 0 && (
              <button
                type="button"
                className="text-[13px] font-medium text-[var(--primary)] hover:underline"
                onClick={() => {
                  markJobsSeen(endedJobs.map((job) => job.id));
                  markNotificationsRead()
                    .then((count) => {
                      setUnread(count);
                      setItems((current) => current?.map((item) => ({ ...item, read: true })) ?? null);
                    })
                    .catch(() => undefined);
                }}
              >
                {t("Mark all read")}
              </button>
            )}
          </div>
          <div className="max-h-[min(26rem,70dvh)] overflow-y-auto">
          {runningJobs.length > 0 && (
            <section aria-label={t("In progress")} className="border-b border-[var(--border-soft)] bg-[var(--surface-subtle)]">
              <h3 className="px-3.5 pt-2.5 text-[12px] font-medium text-[var(--muted-foreground)]">{t("In progress")}</h3>
              <ul>{runningJobs.map((job) => <RunningJob key={job.id} job={job} onOpen={() => openJob(job)} />)}</ul>
            </section>
          )}
          {endedJobs.length > 0 && (
            <ul className="divide-y divide-[var(--border-soft)] border-b border-[var(--border-soft)] last:border-b-0">
              {endedJobs.map((job) => (
                <NoticeRow key={job.id} read={!unseen.has(job.id)} at={job.updated_at} onOpen={() => openJob(job)}>{jobText(job, t)}</NoticeRow>
              ))}
            </ul>
          )}
          {items === null ? (
            <p role="status" className="px-3.5 py-6 text-center text-[13px] text-[var(--muted-foreground)]">{t("Loading…")}</p>
          ) : items.length === 0 ? jobs.length ? null : (
            <p className="px-3.5 py-6 text-center text-[13px] text-[var(--muted-foreground)]">{t("No notifications yet.")}</p>
          ) : (
            <ul className="divide-y divide-[var(--border-soft)]">
              {items.map((item) => (
                <NoticeRow key={item.id} read={item.read} at={item.created_at} onOpen={() => openItem(item)}>{notificationText(item, t)}</NoticeRow>
              ))}
            </ul>
          )}
          </div>
        </div>
      )}
    </div>
  );
}

function NoticeRow({ read, at, onOpen, children }: { read: boolean; at: number; onOpen: () => void; children: string }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="grid w-full grid-cols-[8px_minmax(0,1fr)] gap-x-2.5 px-3.5 py-2.5 text-left text-[14px] text-[var(--foreground)] transition-colors hover:bg-[var(--surface-hover)]"
      >
        <span aria-hidden="true" className={`mt-2 h-[7px] w-[7px] rounded-full ${read ? "" : "bg-[var(--primary)]"}`} />
        <span className={read ? "" : "font-medium"}>{children}</span>
        <span className="col-start-2 block text-[12px] font-normal text-[var(--muted-foreground)]">{new Date(at * 1000).toLocaleString()}</span>
      </button>
    </li>
  );
}
