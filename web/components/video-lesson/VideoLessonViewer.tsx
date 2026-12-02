"use client";

import { Clapperboard, Code2, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { apiUrl } from "@/lib/api";
import type { VideoLessonResult } from "@/lib/video-lesson-types";
import AddVideoLessonToBook from "./AddVideoLessonToBook";
import { OutputFileActions } from "@/components/files/OutputFileActions";

/** Upstream 6b7897a32: the lesson page in a script-only sandboxed frame. */
export default function VideoLessonViewer({
  result,
}: {
  result: VideoLessonResult;
}) {
  const { t } = useTranslation();
  const url = result.page.url;
  const src =
    url.startsWith("http://") || url.startsWith("https://")
      ? url
      : apiUrl(url);

  return (
    <div className="mb-3 space-y-3 rounded-2xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_70%,transparent)] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[12px] font-medium text-[var(--foreground)]">
          <Clapperboard size={14} className="shrink-0" />
          <span className="truncate">{result.title || t("Video Lesson")}</span>
        </div>
        <OutputFileActions
          url={url}
          filename={result.page.filename}
          className="shrink-0"
        />
      </div>

      {/* The page runs model-written code: scripts yes, same-origin access no.
          The server also serves it with a sandbox CSP, so opening it in a new
          tab is just as isolated. */}
      <iframe
        src={src}
        title={result.title || t("Video Lesson")}
        sandbox="allow-scripts"
        allow="fullscreen"
        allowFullScreen
        referrerPolicy="no-referrer"
        loading="lazy"
        className="aspect-video w-full rounded-lg border border-[var(--border)] bg-[var(--inset)]"
      />

      {result.durationSeconds || result.attempts > 1 ? (
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted-foreground)]">
          {result.durationSeconds ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5">
              <Timer size={12} />
              {t("{{seconds}} s", { seconds: result.durationSeconds })}
            </span>
          ) : null}
          {result.attempts > 1 ? (
            <span className="rounded-full border border-[var(--border)] px-2 py-0.5">
              {t("Fixed after {{count}} checks", { count: result.attempts })}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Spec 2026-11-20 §6: published with a book, its readers can play it. */}
      {url.startsWith("/files/outputs/") ? <AddVideoLessonToBook result={result} /> : null}

      {result.code ? (
        <details className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--background)]">
          <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[12px] font-medium text-[var(--foreground)]">
            <Code2 size={14} />
            {t("View Remotion Code")}
          </summary>
          <pre className="max-h-[360px] overflow-auto border-t border-[var(--border)] px-3 py-3 font-mono text-[12px] leading-[1.6] text-[var(--foreground)]">
            {result.code}
          </pre>
        </details>
      ) : null}
    </div>
  );
}
