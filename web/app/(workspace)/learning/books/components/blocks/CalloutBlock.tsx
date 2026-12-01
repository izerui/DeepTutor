"use client";

import {
  Lightbulb,
  AlertTriangle,
  BookmarkCheck,
  Sparkles,
} from "lucide-react";
import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import type { Block } from "@/lib/book-types";

const VARIANT_STYLES: Record<
  string,
  { icon: typeof Lightbulb; rule: string; tint: string; accent: string }
> = {
  key_idea: {
    icon: Lightbulb,
    rule: "border-[var(--warning)]",
    tint: "bg-[var(--background)] text-[var(--foreground)]",
    accent: "text-[var(--warning-foreground)]",
  },
  common_pitfall: {
    icon: AlertTriangle,
    rule: "border-[var(--destructive)]",
    tint: "bg-[var(--background)] text-[var(--foreground)]",
    accent: "text-[var(--destructive)]",
  },
  summary: {
    icon: BookmarkCheck,
    rule: "border-[var(--info)]",
    tint: "bg-[var(--background)] text-[var(--foreground)]",
    accent: "text-[var(--info-foreground)]",
  },
  tip: {
    icon: Sparkles,
    rule: "border-[var(--success)]",
    tint: "bg-[var(--background)] text-[var(--foreground)]",
    accent: "text-[var(--success-foreground)]",
  },
};

export interface CalloutBlockProps {
  block: Block;
}

export default function CalloutBlock({ block }: CalloutBlockProps) {
  const variant = String(block.payload?.variant || "key_idea");
  const label = String(block.payload?.label || variant.replace(/_/g, " "));
  const body = String(block.payload?.body || "");
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.key_idea;
  const Icon = style.icon;
  return (
    <aside
      className={`relative flex gap-3 rounded-lg border-l-[3px] ${style.rule} ${style.tint} py-3 pl-4 pr-4`}
    >
      <Icon className={`mt-[3px] h-4 w-4 shrink-0 ${style.accent}`} />
      <div className="min-w-0 space-y-1">
        <div
          className={`font-sans text-[12.5px] font-semibold ${style.accent}`}
        >
          {label}
        </div>
        <div className="text-[15px] leading-relaxed">
          <MarkdownRenderer
            content={body}
            variant="compact"
            className="text-[15px] [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
            allowHtml={false}
          />
        </div>
      </div>
    </aside>
  );
}
