"use client";

/**
 * The partner's past conversations in the page's right column, grouped by when
 * they were held; choosing one opens it straight back into the chat. The full
 * reader (transcripts, delete) stays on the History tab.
 */

import { Archive, Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { getPartnerSessions, resumePartnerSession, type PartnerSessionInfo } from "@/lib/partners-api";
import { formatRelativeTime, getDayGroupKey } from "@/lib/relative-time";
import { errorText } from "@/lib/server-message";
import { displaySessionTitle } from "@/lib/session-title";

const GROUPS = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "earlier", label: "Earlier" },
] as const;

const seconds = (session: PartnerSessionInfo) => Date.parse(session.updated_at) / 1000 || 0;
function groupOf(session: PartnerSessionInfo): (typeof GROUPS)[number]["key"] {
  const day = getDayGroupKey(seconds(session));
  return day === "today" ? "today" : day === "earlier" ? "earlier" : "week";
}

export default function PartnerSessionList({
  partnerId,
  currentKey,
  refresh,
  disabled = false,
  onOpenSession,
  onShowAll,
}: {
  partnerId: string;
  currentKey: string;
  /** Changes when the list should be read again: a new message, another conversation. */
  refresh: unknown;
  disabled?: boolean;
  /** Same contract as the History tab's Resume. */
  onOpenSession: (sessionKey: string, activeKey: string | null, didCallResume: boolean) => void;
  onShowAll: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [sessions, setSessions] = useState<PartnerSessionInfo[] | null>(null);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    getPartnerSessions(partnerId).then(
      (rows) => alive && (setSessions(rows), setError("")),
      (reason) => alive && setError(errorText(reason, t)),
    );
    return () => {
      alive = false;
    };
  }, [partnerId, refresh, t]);

  const openSession = useCallback(async (session: PartnerSessionInfo) => {
    if (session.session_key === currentKey) return;
    setOpening(session.session_key);
    try {
      const result = session.archived ? await resumePartnerSession(partnerId, session.session_key) : null;
      onOpenSession(session.session_key, result?.active_session_key ?? null, result !== null);
      setError("");
    } catch (reason) {
      setError(errorText(reason, t));
    } finally {
      setOpening("");
    }
  }, [currentKey, onOpenSession, partnerId, t]);

  const titleOf = useCallback((session: PartnerSessionInfo) => displaySessionTitle(session.title, session.archived ? t("Archived") : t("New conversation")), [t]);
  const shown = useMemo(() => {
    const wanted = query.trim().toLocaleLowerCase();
    return (sessions ?? []).filter((session) => !wanted || `${titleOf(session)} ${session.last_message}`.toLocaleLowerCase().includes(wanted));
  }, [query, sessions, titleOf]);

  return (
    <div>
      <div className="px-5 py-2.5">
        <label className="dt-filter-search !w-full">
          <Search size={15} aria-hidden="true" />
          <input type="search" maxLength={200} aria-label={t("Search conversations...")} placeholder={t("Search conversations...")} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      {error ? <p role="alert" className="px-5 pb-2 text-[13px] text-destructive">{error}</p> : null}
      {sessions === null && !error ? (
        <div aria-busy="true" className="space-y-3 px-5 py-2"><span className="dt-sk block h-4 w-3/4" /><span className="dt-sk block h-4 w-1/2" /></div>
      ) : null}
      {sessions && !shown.length ? (
        <p className="px-5 py-3 text-[13px] text-[var(--muted-foreground)]">{query.trim() ? t("No conversations found") : t("No past conversations yet.")}</p>
      ) : null}
      {GROUPS.map((group) => {
        const rows = shown.filter((session) => groupOf(session) === group.key);
        return rows.length ? (
          <section key={group.key}>
            <h3 className="bg-[var(--surface-subtle)] px-5 py-1.5 text-[12px] text-[var(--muted-foreground)]">{t(group.label)}</h3>
            {rows.map((session) => (
              <button key={session.session_key} type="button" disabled={disabled || Boolean(opening)} onClick={() => void openSession(session)}
                aria-current={session.session_key === currentKey ? "true" : undefined} className="dt-conversation w-full text-left disabled:opacity-60">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{titleOf(session)}</span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                    {[seconds(session) ? formatRelativeTime(seconds(session), i18n?.language) : "", t("{{count}} messages", { count: session.message_count })].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {opening === session.session_key ? <Loader2 size={14} className="shrink-0 animate-spin text-[var(--muted-foreground)]" />
                  : session.archived ? <Archive size={14} aria-label={t("Archived")} className="shrink-0 text-[var(--muted-foreground)]" /> : null}
              </button>
            ))}
          </section>
        ) : null;
      })}
      {sessions?.length ? <button type="button" className="dt-link px-5 py-3" onClick={onShowAll}>{t("Read or delete them")}</button> : null}
    </div>
  );
}
