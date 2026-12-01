"use client";

/**
 * "History" beside the chat: the partner's past conversations in a short list,
 * any of which can be opened straight back into the chat. The full reader
 * (transcripts, delete) stays on the History tab.
 */

import { useCallback, useEffect, useState } from "react";
import { Archive, Loader2, MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "@/components/common/Modal";
import {
  getPartnerSessions,
  resumePartnerSession,
  type PartnerSessionInfo,
} from "@/lib/partners-api";
import { displaySessionTitle } from "@/lib/session-title";

function formatWhen(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function PartnerSessionHistory({
  open,
  partnerId,
  currentKey,
  onClose,
  onOpenSession,
  onShowAll,
}: {
  open: boolean;
  partnerId: string;
  currentKey: string;
  onClose: () => void;
  /** Same contract as the History tab's Resume. */
  onOpenSession: (sessionKey: string, activeKey: string | null, didCallResume: boolean) => void;
  onShowAll: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [sessions, setSessions] = useState<PartnerSessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    getPartnerSessions(partnerId)
      .then((rows) => {
        if (!cancelled) setSessions(rows);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : t("Load failed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, partnerId, t]);

  const openSession = useCallback(
    async (session: PartnerSessionInfo) => {
      if (session.session_key === currentKey) {
        onClose();
        return;
      }
      setOpening(session.session_key);
      try {
        const result = session.archived
          ? await resumePartnerSession(partnerId, session.session_key)
          : null;
        onOpenSession(session.session_key, result?.active_session_key ?? null, result !== null);
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : t("Load failed"));
      } finally {
        setOpening("");
      }
    },
    [currentKey, onClose, onOpenSession, partnerId, t],
  );

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={t("Past conversations")}
      width="md"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onShowAll();
            }}
            className="text-[13px] text-[var(--muted-foreground)] underline-offset-2 hover:text-[var(--foreground)] hover:underline"
          >
            {t("Open the History tab")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[13px] text-[var(--foreground)] hover:bg-[var(--secondary)]"
          >
            {t("Close")}
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : (
        <div className="space-y-1.5">
          {error ? (
            <p role="alert" className="text-[13px] text-[var(--destructive)]">
              {error}
            </p>
          ) : null}
          {!error && sessions.length === 0 ? (
            <p className="py-6 text-center text-[14px] text-[var(--muted-foreground)]">
              {t("No past conversations yet.")}
            </p>
          ) : null}
          {sessions.map((session) => {
            const current = session.session_key === currentKey;
            return (
              <button
                key={session.session_key}
                type="button"
                onClick={() => void openSession(session)}
                disabled={Boolean(opening)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-60 ${
                  current
                    ? "border-[var(--ring)] bg-[var(--secondary)]"
                    : "border-[var(--border)] hover:bg-[var(--secondary)]"
                }`}
              >
                {session.archived ? (
                  <Archive className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                ) : (
                  <MessageSquareText className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">
                    {displaySessionTitle(
                      session.title,
                      session.archived ? t("Archived") : t("New conversation"),
                    )}
                  </span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                    {[
                      formatWhen(session.updated_at, i18n.language),
                      t("{{count}} messages", { count: session.message_count }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {opening === session.session_key ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--muted-foreground)]" />
                ) : current ? (
                  <span className="shrink-0 rounded-full bg-[var(--card)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
                    {t("Current")}
                  </span>
                ) : (
                  <span className="shrink-0 text-[12px] text-[var(--foreground)]">{t("Open")}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
