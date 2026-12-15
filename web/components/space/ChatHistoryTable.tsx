"use client";

import { Archive, ArchiveRestore, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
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
import Tooltip from "@/shared/ui/Tooltip";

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

const CELL = "px-4 py-3 align-middle";
const HEAD = "px-4 py-2.5 text-left text-[12px] font-medium text-[var(--muted-foreground)]";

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

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
      <table className="w-full table-fixed border-collapse text-[14px]">
        <thead className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_40%,transparent)]">
          <tr>
            <th className={HEAD}>{t("Conversation")}</th>
            <th className={`${HEAD} hidden w-[150px] md:table-cell`}>
              {t("Personal subject label")}
            </th>
            <th className={`${HEAD} hidden w-[120px] lg:table-cell`}>{t("Mode")}</th>
            <th className={`${HEAD} hidden w-[140px] sm:table-cell`}>{t("Last activity")}</th>
            <th className={`${HEAD} hidden w-[80px] lg:table-cell`}>{t("Messages")}</th>
            <th className={`${HEAD} hidden w-[90px] sm:table-cell`}>{t("Status")}</th>
            <th className={`${HEAD} w-[112px] sm:w-[190px]`}>
              <span className="sr-only">{t("Actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => {
            const prefs = session.preferences ?? {};
            const course = prefs.course_id ? courseById.get(prefs.course_id) : undefined;
            const archived = Boolean(prefs.archived);
            const busy = busyId === session.session_id;
            const title = displaySessionTitle(session.title, placeholder);
            const excerpt = (session as { match_excerpt?: string }).match_excerpt;
            return (
              <tr
                key={`${session.content_workspace_id ?? ""}:${session.session_id}`}
                className="border-t border-[color-mix(in_srgb,var(--border)_60%,transparent)] first:border-t-0 hover:bg-[color-mix(in_srgb,var(--secondary)_40%,transparent)]"
              >
                <td className={CELL}>
                  <button
                    type="button"
                    onClick={() => onOpen(session.session_id)}
                    className="block w-full min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    <span
                      className={`block truncate font-medium text-[var(--foreground)] ${
                        isPlaceholderSessionTitle(session.title) ? "italic" : ""
                      }`}
                    >
                      {title}
                    </span>
                    {excerpt ? (
                      <span className="mt-0.5 block truncate text-[12px] text-[var(--muted-foreground)]">
                        {excerpt}
                      </span>
                    ) : null}
                  </button>
                </td>
                <td className={`${CELL} hidden md:table-cell`}>
                  {course ? (
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      {/* Prototype space.html: the subject's face, as on its card. */}
                      <TutorFace kind={faceForKey(`subject:${course.id}`)} size={22} />
                      <span className="truncate">{course.name}</span>
                    </span>
                  ) : (
                    <span className="text-[var(--muted-foreground)]">{t("Unclassified")}</span>
                  )}
                </td>
                <td className={`${CELL} hidden truncate text-[var(--muted-foreground)] lg:table-cell`}>
                  {t(sessionModeKey(session))}
                </td>
                <td className={`${CELL} hidden truncate text-[var(--muted-foreground)] sm:table-cell`}>
                  {formatRelativeTime(session.updated_at, i18n.language)}
                </td>
                <td className={`${CELL} hidden tabular-nums text-[var(--muted-foreground)] lg:table-cell`}>
                  {session.message_count}
                </td>
                <td className={`${CELL} hidden sm:table-cell`}>{statusCell(session)}</td>
                <td className={`${CELL} text-right`}>
                  <div className="inline-flex items-center justify-end gap-0.5 whitespace-nowrap">
                    {archived ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRestore(session.session_id)}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <ArchiveRestore size={13} strokeWidth={1.8} />
                        )}
                        {t("Unarchive")}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpen(session.session_id)}
                          className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--border-hover)]"
                        >
                          <RotateCcw size={13} strokeWidth={1.8} aria-hidden />
                          {/* On a phone the title needs the width; the icon stands for Reopen. */}
                          <span className="sr-only sm:not-sr-only">{t("Reopen")}</span>
                        </button>
                        <Tooltip label={t("Archive")} side="top">
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={t("Archive")}
                            onClick={() => onArchive(session.session_id)}
                            className="rounded-full p-2 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Archive size={14} strokeWidth={1.8} />
                            )}
                          </button>
                        </Tooltip>
                      </>
                    )}
                    <Tooltip label={t("Delete permanently")} side="top">
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={t("Delete permanently")}
                        onClick={() => onDelete(session.session_id)}
                        className="rounded-full p-2 text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] hover:text-[var(--destructive)] disabled:opacity-50"
                      >
                        <Trash2 size={14} strokeWidth={1.8} />
                      </button>
                    </Tooltip>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
