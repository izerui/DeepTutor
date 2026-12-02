"use client";

/**
 * "Searched <library> · <file> p.134" under a partner's answer: the sources
 * its retrieval and web tools reported for that turn, read from the turn's
 * own ``sources`` events. Renders nothing when the turn cited nothing.
 */

import { BookOpen, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { StreamEvent } from "@/features/chat/model/protocol";

export interface SourceGroup {
  kind: "library" | "web";
  /** Library (knowledge base) name, or the page title for the web. */
  label: string;
  /** File inside the library, when the retrieval named one. */
  detail: string;
  pages: string[];
  url: string;
}

const MAX_GROUPS = 3;

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Fold a turn's ``sources`` events into one entry per library file / page. */
export function collectSourceGroups(events: StreamEvent[] | undefined): SourceGroup[] {
  const groups = new Map<string, SourceGroup>();
  for (const event of events ?? []) {
    if (event.type !== "sources") continue;
    const list = (event.metadata as { sources?: unknown } | undefined)?.sources;
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || typeof raw !== "object") continue;
      const source = raw as Record<string, unknown>;
      const url = text(source.url);
      const kb = text(source.kb_name);
      if (source.type === "web" || (!kb && url)) {
        if (!url) continue;
        const key = `web:${url}`;
        if (!groups.has(key)) {
          groups.set(key, {
            kind: "web",
            label: text(source.title) || hostOf(url),
            detail: "",
            pages: [],
            url,
          });
        }
        continue;
      }
      if (!kb) continue;
      const file = text(source.title) || text(source.file_name);
      const key = `kb:${kb}\u0000${file}`;
      const group = groups.get(key) ?? {
        kind: "library" as const,
        label: kb,
        detail: file && file !== kb ? file : "",
        pages: [],
        url: "",
      };
      const page = text(source.page_label) || text(source.page);
      if (page && page !== "0" && !group.pages.includes(page)) group.pages.push(page);
      groups.set(key, group);
    }
  }
  return [...groups.values()];
}

export default function PartnerSourcesStrip({
  events,
}: {
  events?: StreamEvent[];
}) {
  const { t } = useTranslation();
  const groups = collectSourceGroups(events);
  if (groups.length === 0) return null;
  const shown = groups.slice(0, MAX_GROUPS);
  const hidden = groups.length - shown.length;

  return (
    <div
      data-testid="partner-sources"
      className="mt-2 flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--secondary)] px-3 py-2 text-[12.5px] text-[var(--muted-foreground)]"
    >
      {shown.map((group) => (
        <div key={`${group.kind}:${group.label}:${group.detail}:${group.url}`} className="flex min-w-0 items-center gap-1.5">
          {group.kind === "web" ? (
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden />
          ) : (
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
          )}
          <span className="shrink-0">{t("Searched")}</span>
          {group.kind === "web" ? (
            <a
              href={group.url}
              target="_blank"
              rel="noreferrer noopener"
              className="min-w-0 truncate font-medium text-[var(--foreground)] underline-offset-2 hover:underline"
            >
              {group.label}
            </a>
          ) : (
            <span className="min-w-0 truncate">
              <span className="font-medium text-[var(--foreground)]">{group.label}</span>
              {group.detail ? ` · ${group.detail}` : ""}
            </span>
          )}
          {group.pages.length > 0 ? (
            <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--card)] px-1.5 text-[12px] text-[var(--foreground)]">
              {group.pages
                .slice(0, 4)
                .map((page) => t("p.{{page}}", { page }))
                .join(", ")}
              {group.pages.length > 4 ? "…" : ""}
            </span>
          ) : null}
        </div>
      ))}
      {hidden > 0 ? (
        <div className="pl-5">{t("+{{count}} more sources", { count: hidden })}</div>
      ) : null}
    </div>
  );
}
