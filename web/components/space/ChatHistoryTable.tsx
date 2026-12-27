"use client";

import { Archive, ArchiveRestore, Loader2, Trash2 } from "lucide-react";
import { ItemMark } from "@/components/common/Marks";
import { useTranslation } from "react-i18next";

import { deriveSessionMark } from "@/components/sidebar/SessionAvatar";
import { CHAT_CAPABILITIES } from "@/features/capabilities/presentation";
import type { StudyCourse } from "@/lib/courses-api";
import { formatRelativeTime } from "@/lib/relative-time";
import type { SessionSummary } from "@/lib/session-api";
import {
  displaySessionTitle,
  isPlaceholderSessionTitle,
} from "@/lib/session-title";
import { useUnreadSessions } from "@/lib/session-unread";
import { DataTable, NameCell, type Column } from "@/shared/ui/DataTable";
import { MoreMenu } from "@/shared/ui/MoreMenu";

/**
 * The i18n key naming the mode a conversation was held in: the surface it
 * belongs to first (a reading or study conversation reopens there), then the
 * capability its turns ran with.
 */
export function sessionModeKey(session: SessionSummary): string {
  const prefs = session.preferences ?? {};
  if (prefs.session_kind === "selection_tutor") return "Tutor threads";
  if (prefs.workspace_mode === "immersive_reading") return "Immersive Reading";
  if (prefs.workspace_mode === "mastery_path" || prefs.mastery_path_id)
    return "Mastery Path";
  // Plain chats are stored as "chat" but listed under the "" capability.
  const capability = prefs.capability === "chat" ? "" : prefs.capability ?? "";
  const known = CHAT_CAPABILITIES.find((cap) => cap.value === capability);
  if (known) return known.label;
  return capability || "Chat";
}

interface ChatHistoryTableProps {
  sessions: SessionSummary[];
  courses: StudyCourse[];
  /** Conversation whose archive flag is being changed right now. */
  busyId?: string | null;
  onOpen: (sessionId: string) => void;
  onArchive: (sessionId: string) => void;
  onRestore: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
}

/** Table view of the learning space's conversations (2026-12 prototype). */
export default function ChatHistoryTable({
  sessions,
  courses,
  busyId = null,
  onOpen,
  onArchive,
  onRestore,
  onDelete,
}: ChatHistoryTableProps) {
  const { t, i18n } = useTranslation();
  const unread = useUnreadSessions();
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const placeholder = t("New chat");

  const statusCell = (session: SessionSummary) => {
    const mark = deriveSessionMark(session, undefined, unread);
    if (mark === "running")
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--warning-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--warning-foreground)]">
          <Loader2 size={11} className="animate-spin" aria-hidden />
          {t("Running")}
        </span>
      );
    if (mark === "failed")
      return (
        <span className="rounded-full bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)] px-2 py-0.5 text-[12px] font-medium text-[var(--destructive)]">
          {t("Failed")}
        </span>
      );
    if (mark === "unread")
      return (
        <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-[12px] font-medium text-[var(--primary-foreground)]">
          {t("Unread")}
        </span>
      );
    return <span className="text-[12px] text-[var(--muted-foreground)]">{t("Idle")}</span>;
  };

  const columns: Column<SessionSummary>[] = [
    {
      key: "title", header: t("Conversation"), sort: (session) => displaySessionTitle(session.title, placeholder),
      cell: (session) => (
        <button type="button" onClick={() => onOpen(session.session_id)} className="group block w-full min-w-0 text-left">
          <NameCell
            title={<span className={`group-hover:text-[var(--primary)] ${isPlaceholderSessionTitle(session.title) ? "italic" : ""}`}>{displaySessionTitle(session.title, placeholder)}</span>}
            detail={(session as { match_excerpt?: string }).match_excerpt ?? t(sessionModeKey(session))}
          />
        </button>
      ),
    },
    {
      key: "subject", header: t("Personal subject label"), hideBelow: "xl", sort: (session) => courseById.get(session.preferences?.course_id ?? "")?.name ?? null,
      cell: (session) => {
        const course = courseById.get(session.preferences?.course_id ?? "");
        return course ? (
          <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
            {/* Prototype space.html: the subject's face, as on its card. */}
            <ItemMark id={`subject:${course.id}`} size={22} />
            <span className="truncate">{course.name}</span>
          </span>
        ) : <span className="text-[var(--muted-foreground)]">{t("Unclassified")}</span>;
      },
    },
    { key: "messages", header: t("Messages"), align: "right", hideBelow: "xl", sort: (session) => session.message_count ?? 0, cell: (session) => session.message_count },
    { key: "status", header: t("Status"), hideBelow: "xl", cell: statusCell },
    { key: "updated", header: t("Last activity"), align: "right", hideBelow: "lg", phone: "second", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (session) => session.updated_at, cell: (session) => formatRelativeTime(session.updated_at, i18n.language) },
    {
      key: "actions", header: <span className="sr-only">{t("Actions")}</span>, align: "right", phone: "end",
      cell: (session) => {
        const busy = busyId === session.session_id;
        const archived = Boolean(session.preferences?.archived);
        return (
          <span className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
            {archived ? (
              <button type="button" disabled={busy} onClick={() => onRestore(session.session_id)} className={ROW_ACTION}>
                {busy ? <Loader2 size={13} className="animate-spin" /> : <ArchiveRestore size={13} strokeWidth={1.8} />}
                {t("Unarchive")}
              </button>
            ) : (
              <button type="button" onClick={() => onOpen(session.session_id)} className={`${ROW_ACTION} max-sm:hidden`}>{t("Reopen")}</button>
            )}
            <MoreMenu label={t("More actions")} items={[
              !archived && { key: "archive", label: t("Archive"), icon: <Archive size={14} strokeWidth={1.8} aria-hidden />, disabled: busy, onSelect: () => onArchive(session.session_id) },
              { key: "delete", label: t("Delete permanently"), icon: <Trash2 size={14} strokeWidth={1.8} aria-hidden />, danger: true, disabled: busy, onSelect: () => onDelete(session.session_id) },
            ]} />
          </span>
        );
      },
    },
  ];
  return (
    <DataTable label={t("Chat History")} storageKey="chat-history" rowTestId="chat-history-row" rows={sessions} columns={columns}
      rowKey={(session) => `${session.content_workspace_id ?? ""}:${session.session_id}`} />
  );
}

const ROW_ACTION = "inline-flex h-8 items-center gap-1.5 rounded-sm border border-[var(--border)] bg-[var(--card)] px-2.5 text-[13px] font-medium hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] disabled:opacity-50";
