"use client";

import { useTranslation } from "react-i18next";
import { Globe, Lock, Star } from "lucide-react";
import { SourceBadge } from "@/components/common/SourceBadge";
import type { KnowledgeBase } from "@/lib/knowledge-helpers";
import type { Provenance } from "@/lib/provenance";

/** The server's provenance; older payloads without it fall back on ``owned``. */
export const kbProvenance = (kb: {
  provenance?: Provenance;
  owned?: boolean;
  created_by_name?: string;
}): Provenance =>
  kb.provenance ?? {
    kind: kb.owned === false ? "shared" : "own",
    name: kb.created_by_name ?? "",
  };

export const KB_TAG_CLASS =
  "inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-medium";

/**
 * Where a knowledge base comes from and who can use it (2026-12 layout):
 * Default · provenance · "From the learning market · read-only" · Public/Private.
 * Read-only libraries are the public ones another author published, which a
 * learner reaches through the marketplace; they can retrieve but not edit.
 */
export default function KbSourceTags({
  kb,
  showDefault = true,
}: {
  kb: KnowledgeBase;
  showDefault?: boolean;
}) {
  const { t } = useTranslation();
  const provenance = kbProvenance(kb);
  return (
    <>
      {showDefault && kb.is_default && (
        <span
          // A property like "Mine" and "Private", not a state: keep it quiet so a
          // real state beside it (an indexing error) is what stands out.
          className={`${KB_TAG_CLASS} border border-[var(--border)] text-[var(--foreground)]`}
        >
          <Star className="h-3 w-3 text-[var(--primary)]" fill="currentColor" />
          {t("Default")}
        </span>
      )}
      <SourceBadge
        provenance={provenance}
        className="!h-[22px] !py-0 !text-[12px] leading-[22px]"
      />
      {kb.read_only && provenance.kind !== "own" && (
        <span
          data-testid="kb-tag-readonly"
          className={`${KB_TAG_CLASS} bg-[var(--secondary)] text-[var(--muted-foreground)]`}
        >
          <Lock className="h-3 w-3" />
          {t("From the learning market · read-only")}
        </span>
      )}
      {kb.visibility === "public" ? (
        <span
          data-testid="kb-tag-visibility"
          className={`${KB_TAG_CLASS} border border-[var(--border)] text-[var(--muted-foreground)]`}
        >
          <Globe className="h-3 w-3" />
          {t("Public")}
        </span>
      ) : kb.visibility === "private" ? (
        <span
          data-testid="kb-tag-visibility"
          className={`${KB_TAG_CLASS} border border-[var(--border)] text-[var(--muted-foreground)]`}
        >
          <Lock className="h-3 w-3" />
          {t("Private")}
        </span>
      ) : null}
    </>
  );
}
