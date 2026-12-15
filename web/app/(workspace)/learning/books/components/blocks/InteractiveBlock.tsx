"use client";

import VisualizationViewer from "@/components/visualize/VisualizationViewer";
import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import { MousePointerClick } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Block } from "@/lib/book-types";
import type { VisualizeResult } from "@/lib/visualize-types";

export interface InteractiveBlockProps {
  block: Block;
}

export default function InteractiveBlock({ block }: InteractiveBlockProps) {
  const { t } = useTranslation();
  const code =
    (block.payload?.code as
      | { language?: string; content?: string }
      | undefined) || {};
  const content = String(code.content || "");
  const description = block.payload?.description
    ? String(block.payload.description)
    : "";
  const chartType = block.payload?.chart_type
    ? String(block.payload.chart_type)
    : "interactive";

  if (!content.trim()) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_40%,transparent)] p-4 text-xs italic text-[var(--muted-foreground)]">
        {t("(Interactive payload is empty)")}
      </div>
    );
  }

  const result: VisualizeResult = {
    schema_version: "deeptutor.visualization/v1",
    response: description,
    render_type: "html",
    renderer: {
      id: "html",
      version: "1.0.0",
      target: "native",
      native_renderer: "html",
      entry_url: "",
    },
    payload: { format: "text/html", data: content },
    presentation: {
      title: "",
      description,
      alt_text: description,
      aspect_ratio: "",
    },
    interaction: { events: ["prompt", "resize"] },
    fallback: {},
    code: { language: "html", content },
    analysis: {
      render_type: "html",
      description,
      data_description: "",
      chart_type: chartType,
      visual_elements: [],
      rationale: "",
    },
    review: {
      optimized_code: "",
      changed: false,
      review_notes: "",
    },
  };

  // An interactive page reads as one: a titled panel the reader is invited
  // to play with, the generated figure, and its caption under it.
  const title = (block.title || "").trim();
  return (
    // Prototype book-read.html: no card around it; the page itself holds it.
    <figure className="my-2">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {title && (
          <h3 className="font-serif text-[18px] font-bold leading-snug text-[var(--foreground)]">
            {title}
          </h3>
        )}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-surface)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--success-foreground)]">
          <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
          {t("Interactive — drag the controls")}
        </span>
      </div>
      <VisualizationViewer result={result} />
      {description && (
        <figcaption className="mt-2 font-sans text-[12px] leading-snug text-[var(--muted-foreground)]">
          <MarkdownRenderer content={description} variant="compact" className="font-sans text-[12px] [&_*]:!font-sans [&_*]:!text-[12px] [&_*]:!font-normal [&_p]:my-0" />
        </figcaption>
      )}
    </figure>
  );
}
