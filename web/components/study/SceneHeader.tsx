import type { ReactNode } from "react";
import { PageTitle } from "@/components/layout/PageTitle";

/** A square icon button of a scene's title row. */
export const sceneIconClass =
  "dt-hit dt-action inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:opacity-50";

/**
 * The title row of a page that fills the screen — a conversation, a chapter, a
 * document, a video (prototype `.chead`): what it is, one line about it, and
 * what can be done, over a thin rule. It never scrolls away.
 */
export function SceneHeader({ lead, title, badge, meta, tabs, actions }: {
  lead?: ReactNode;
  title: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  tabs?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--border-soft)] px-4 py-3 md:px-5">
      {/* The title keeps room for a few words; in a narrow column the actions go under it instead. */}
      <div className="flex min-w-[min(100%,11rem)] flex-1 items-center gap-3 max-sm:w-full max-sm:flex-none">
        {lead}
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <PageTitle className="truncate text-[20px] font-semibold leading-snug tracking-[-0.015em]">{title}</PageTitle>
            {badge}
          </div>
          {meta ? <div className="truncate text-[13px] text-[var(--muted-foreground)]">{meta}</div> : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2 max-sm:w-full">{actions}</div> : null}
      {tabs ? <div className="-mb-3 basis-full">{tabs}</div> : null}
    </header>
  );
}
