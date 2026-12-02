"use client";

/**
 * MCP servers that are not connected right now. A server that failed to
 * connect contributes no tools to the picker, so without this row it would
 * simply be missing; here it says why and offers a retry.
 */

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plug, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getPartnerMcpStatus,
  retryPartnerMcpServer,
  type PartnerMcpServerStatus,
} from "@/lib/partners-api";

const ISSUE_STATES = new Set(["error", "connecting", "needs_auth"]);

export default function McpServerIssues({
  onReconnected,
  heading,
}: {
  /** Called after a retry brought a server back, so tools can be re-read. */
  onReconnected?: () => void;
  /** Shown above the rows when the caller has no section heading of its own. */
  heading?: string;
}) {
  const { t } = useTranslation();
  const [servers, setServers] = useState<PartnerMcpServerStatus[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPartnerMcpStatus()
      .then((rows) => {
        if (!cancelled) setServers(rows);
      })
      .catch(() => {
        // Status is advisory: the picker still works without it.
        if (!cancelled) setServers([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const retry = useCallback(
    async (name: string) => {
      setBusy(name);
      setNotice("");
      try {
        const result = await retryPartnerMcpServer(name);
        setServers(result.servers);
        const row = result.servers.find((server) => server.name === name);
        if (row?.status === "connected") {
          setNotice(t("{{name}} connected", { name }));
          onReconnected?.();
        } else if (!result.retried) {
          setNotice(t("Just retried — wait a few seconds and try again."));
        } else {
          setNotice(t("Still can't connect to {{name}}", { name }));
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : t("Action failed"));
      } finally {
        setBusy(null);
      }
    },
    [onReconnected, t],
  );

  const issues = servers.filter((server) => ISSUE_STATES.has(server.status));
  if (issues.length === 0 && !notice) return null;

  return (
    <div className="space-y-1.5">
      {heading ? (
        <h4 className="text-[13px] font-medium text-[var(--muted-foreground)]">
          {heading}
        </h4>
      ) : null}
      {issues.map((server) => (
        <div
          key={server.name}
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-[var(--border)] px-3 py-2"
        >
          <Plug className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
          <span className="text-[13px] font-semibold text-[var(--foreground)]">
            {server.name}
          </span>
          {server.status === "error" ? (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)] px-2 py-0.5 text-[12px] text-[var(--destructive)]">
              {t("Connection failed")}
            </span>
          ) : server.status === "needs_auth" ? (
            <span className="rounded-full bg-[var(--warning-surface)] px-2 py-0.5 text-[12px] text-[var(--warning-foreground)]">
              {t("Needs authorization")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--muted-foreground)]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              {t("Connecting")}
            </span>
          )}
          {server.status === "error" ? (
            <button
              type="button"
              onClick={() => void retry(server.name)}
              disabled={busy !== null}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[12px] text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] disabled:opacity-50"
            >
              {busy === server.name ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              ) : (
                <RefreshCw className="h-3 w-3" aria-hidden />
              )}
              {t("Retry")}
            </button>
          ) : null}
          {server.error ? (
            <p className="w-full truncate text-[12px] text-[var(--muted-foreground)]" title={server.error}>
              {server.error}
            </p>
          ) : null}
        </div>
      ))}
      {notice ? (
        <p role="status" className="px-1 text-[12px] text-[var(--muted-foreground)]">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
