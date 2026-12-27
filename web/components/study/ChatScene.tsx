"use client";

import { PanelRight, X } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useAppShell } from "@/context/AppShellContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import Tooltip from "@/shared/ui/Tooltip";

/**
 * A conversation that fills the page (prototype ask.html): its title row, the
 * talk, and one 344px column at the right. Below 1081px that column is a sheet.
 * Folding it is one preference, shared with the chat's own list.
 */
export function ChatScene({ lead, title, badge, meta, tabs, actions, side, sideLabel, children }: {
  lead?: ReactNode;
  title: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  tabs?: ReactNode;
  actions?: ReactNode;
  /** The right column; none leaves the whole width to the content. */
  side?: ReactNode;
  sideLabel?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { sidebarCollapsed, setSidebarCollapsed } = useAppShell();
  const wide = useMediaQuery("(min-width: 1081px)");
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, open]);
  const shown = Boolean(side) && !(wide && sidebarCollapsed);
  return (
    <div className="dt-list-page" data-detail={shown ? "" : undefined}>
      <div className="flex min-h-0 min-w-0 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--border-soft)] px-4 py-3 md:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:w-full max-sm:flex-none">
            {lead}
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-[20px] font-semibold leading-snug tracking-[-0.015em]">{title}</h1>
                {badge}
              </div>
              {meta ? <div className="truncate text-[13px] text-[var(--muted-foreground)]">{meta}</div> : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 max-sm:w-full">
            {actions}
            {side ? (
              <Tooltip label={t("Show or hide the right column")} side="bottom">
                <button
                  type="button"
                  aria-label={t("Show or hide the right column")}
                  onClick={() => (wide ? setSidebarCollapsed(!sidebarCollapsed) : setOpen(true))}
                  className="dt-action inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                >
                  <PanelRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </Tooltip>
            ) : null}
          </div>
          {tabs ? <div className="-mb-3 basis-full">{tabs}</div> : null}
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
      {shown ? (
        <>
          <div aria-hidden="true" className="dt-sheet-mask" data-open={open || undefined} onClick={close} />
          <aside aria-label={sideLabel} className="dt-detail" data-open={open || undefined}>
            <button type="button" onClick={close} aria-label={t("Close")} className="dt-detail-close"><X size={16} strokeWidth={1.8} aria-hidden="true" /></button>
            {side}
          </aside>
        </>
      ) : null}
    </div>
  );
}
