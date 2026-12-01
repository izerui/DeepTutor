"use client";

import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import {
  kbHasLiveProgress,
  kbNeedsReindex,
  kbEmbeddingUnavailable,
  resolveKbStatus,
  type KnowledgeBase,
} from "@/lib/knowledge-helpers";

interface KbStatusBadgeProps {
  kb: KnowledgeBase;
  isReindexingLocally?: boolean;
}

export default function KbStatusBadge({
  kb,
  isReindexingLocally = false,
}: KbStatusBadgeProps) {
  const { t } = useTranslation();
  const status = resolveKbStatus(kb);
  const needsReindex = kbNeedsReindex(kb);
  const isLive = kbHasLiveProgress(kb) || isReindexingLocally;
  const isError = status === "error";
  const embeddingUnavailable = kbEmbeddingUnavailable(kb);
  const isReady = status === "ready" && !needsReindex && !embeddingUnavailable;

  const tone =
    needsReindex || embeddingUnavailable
      ? "bg-[var(--warning-surface)] text-[var(--warning-foreground)]"
      : isError
        ? "bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-[var(--destructive)]"
        : isLive
          ? "bg-[var(--warning-surface)] text-[var(--warning-foreground)]"
          : "bg-[var(--success-surface)] text-[var(--success-foreground)]";

  const Icon = isLive ? Clock3 : isReady ? CheckCircle2 : AlertTriangle;

  const label =
    !isLive && embeddingUnavailable
      ? kb.metadata?.embedding_status === "missing"
        ? t("Embedding model deleted")
        : t("Check embedding model")
      : needsReindex
        ? t("Needs reindex")
        : isError
          ? t("Error")
          : isLive
            ? t("Processing live")
            : isReady
              ? t("Indexed")
              : status.replaceAll("_", " ");

  return (
    <span
      className={`inline-flex h-[22px] items-center gap-1 rounded-full px-2 text-[12px] font-medium ${tone}`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}
