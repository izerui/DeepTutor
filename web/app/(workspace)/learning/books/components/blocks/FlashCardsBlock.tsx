"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import type { Block } from "@/lib/book-types";

interface Card {
  front?: string;
  back?: string;
  hint?: string;
}

export interface FlashCardsBlockProps {
  block: Block;
}

export default function FlashCardsBlock({ block }: FlashCardsBlockProps) {
  const { t } = useTranslation();
  const cards = (block.payload?.cards as Card[] | undefined) || [];
  const [idx, setIdx] = useState(0);
  const [showBack, setShowBack] = useState(false);
  if (cards.length === 0) return null;
  const card = cards[Math.min(idx, cards.length - 1)] || {};

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 font-sans">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--muted-foreground)]">
          {t("Flash Cards")}
        </span>
        <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">
          {idx + 1} / {cards.length}
        </span>
      </div>
      <button
        onClick={() => setShowBack((v) => !v)}
        className="mt-3 flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-8 text-center shadow-[0_8px_20px_rgba(60,50,30,0.06)] transition hover:border-[var(--ring)]"
      >
        <span className="text-[12px] text-[var(--muted-foreground)]">
          {showBack ? t("Answer") : t("Question")}
        </span>
        <div className="text-[17px] font-semibold leading-relaxed text-[var(--foreground)]">
          <MarkdownRenderer
            content={String((showBack ? card.back : card.front) ?? "")}
            variant="compact"
            className="font-sans text-[17px] font-semibold [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
            allowHtml={false}
          />
        </div>
        {!showBack && card.hint && (
          <div className="text-[13px] italic text-[var(--muted-foreground)]">
            <MarkdownRenderer
              content={`${t("Hint")}: ${card.hint}`}
              variant="compact"
              className="font-sans text-[13px] italic [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_p]:my-0"
              allowHtml={false}
            />
          </div>
        )}
      </button>
      <div className="mt-3 flex items-center justify-between">
        <button
          onClick={() => {
            setShowBack(false);
            setIdx((i) => Math.max(0, i - 1));
          }}
          disabled={idx === 0}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] text-[var(--foreground)] transition-colors hover:bg-[var(--background)] disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> {t("Prev")}
        </button>
        <button
          onClick={() => setShowBack((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] text-[var(--foreground)] transition-colors hover:bg-[var(--background)] disabled:opacity-30"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {t("Flip")}
        </button>
        <button
          onClick={() => {
            setShowBack(false);
            setIdx((i) => Math.min(cards.length - 1, i + 1));
          }}
          disabled={idx >= cards.length - 1}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-[13px] text-[var(--foreground)] transition-colors hover:bg-[var(--background)] disabled:opacity-30"
        >
          {t("Next")} <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
