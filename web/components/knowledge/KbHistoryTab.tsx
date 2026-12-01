"use client";

import { useTranslation } from "react-i18next";
import type { HistoryEntry } from "@/hooks/useKnowledgeHistory";
import {
  formatKnowledgeTimestamp,
  type KnowledgeBase,
} from "@/lib/knowledge-helpers";
import KbUpdateHistory from "./KbUpdateHistory";

type Tone = "ok" | "bad" | "plain";

const INDEX_ACTION_LABELS: Record<string, string> = {
  create: "First index",
  upload: "Documents added",
  reindex: "Index rebuilt",
  link: "Existing index linked",
};

interface TimelineItem {
  at: string;
  sort: number;
  title: string;
  detail?: string;
  tone: Tone;
}

/**
 * The server-side record of a KB's changes: when it was created, each index
 * version that was built, and the last indexing run. Newest first.
 */
export function kbServerTimeline(
  kb: KnowledgeBase,
  t: (key: string, values?: Record<string, unknown>) => string,
): TimelineItem[] {
  const items: TimelineItem[] = [];
  const meta = kb.metadata ?? {};
  const push = (raw: string | undefined, item: Omit<TimelineItem, "at" | "sort">) => {
    if (!raw) return;
    const sort = Date.parse(raw);
    if (Number.isNaN(sort)) return;
    items.push({ ...item, at: formatKnowledgeTimestamp(raw) || raw, sort });
  };
  push(meta.created_at, { title: t("Knowledge base created"), tone: "plain" });
  for (const version of kb.statistics?.index_versions ?? []) {
    const model = version.embedding_model || version.model;
    push(version.created_at, {
      title: t("Index version {{version}} built", {
        version: version.version || version.signature?.slice(0, 8) || "",
      }),
      detail: [version.provider, model].filter(Boolean).join(" · ") ||
        undefined,
      tone: version.failure_summary ? "bad" : version.ready ? "ok" : "plain",
    });
  }
  if (meta.last_indexed_at) {
    push(meta.last_indexed_at, {
      title: t("Last indexing run"),
      detail: [
        meta.last_indexed_action
          ? t(INDEX_ACTION_LABELS[meta.last_indexed_action] ?? meta.last_indexed_action)
          : "",
        typeof meta.last_indexed_count === "number"
          ? t("{{count}} documents", { count: meta.last_indexed_count })
          : "",
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
      tone: "ok",
    });
  }
  return items.sort((a, b) => b.sort - a.sort);
}

const DOT: Record<Tone, string> = {
  ok: "bg-[var(--success)]",
  bad: "bg-[var(--destructive)]",
  plain: "bg-[var(--muted-foreground)]",
};

/** The Update history tab: the server timeline, then this browser's task log. */
export default function KbHistoryTab({
  kb,
  history,
  onClearHistory,
}: {
  kb: KnowledgeBase;
  history: HistoryEntry[];
  onClearHistory: () => void;
}) {
  const { t } = useTranslation();
  const timeline = kbServerTimeline(kb, t);
  return (
    <div className="space-y-6">
      <section className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] px-5 py-4">
        {timeline.length === 0 ? (
          <p className="text-[14px] text-[var(--muted-foreground)]">
            {t("No changes recorded yet.")}
          </p>
        ) : (
          <ol className="relative space-y-4 before:absolute before:bottom-1 before:left-[5px] before:top-1 before:w-px before:bg-[var(--border)]">
            {timeline.map((item, index) => (
              <li key={`${item.sort}-${index}`} className="relative flex gap-3 pl-0">
                <span
                  aria-hidden
                  className={`relative z-[1] mt-[7px] h-[11px] w-[11px] shrink-0 rounded-full border-2 border-[var(--card)] ${DOT[item.tone]}`}
                />
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--foreground)]">
                    {item.title}
                  </div>
                  <div className="text-[13px] text-[var(--muted-foreground)]">
                    {item.at}
                    {item.detail ? ` · ${item.detail}` : ""}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="space-y-2">
        <p className="text-[13px] text-[var(--muted-foreground)]">
          {t("Uploads and rebuilds started from this browser, with their logs:")}
        </p>
        {history.length > 0 ? (
          <KbUpdateHistory entries={history} onClear={onClearHistory} />
        ) : (
          <p className="rounded-[18px] border border-dashed border-[var(--border)] px-4 py-5 text-center text-[13px] text-[var(--muted-foreground)]">
            {t("No uploads or rebuilds from this browser yet.")}
          </p>
        )}
      </section>
    </div>
  );
}
