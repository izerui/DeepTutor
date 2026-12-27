"use client";

import { useTranslation } from "react-i18next";

export function PartnerStatus({ running }: { running: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">
      <span aria-hidden className={`size-[7px] shrink-0 rounded-full ${running ? "dt-live-dot bg-[var(--success)]" : "bg-[var(--border)]"}`} />
      {running ? t("Running") : t("Stopped")}
    </span>
  );
}
