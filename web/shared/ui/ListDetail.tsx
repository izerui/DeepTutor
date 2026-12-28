"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTutorFocus } from "@/lib/tutor-focus";
import { useOverlay } from "./useOverlay";

/**
 * The list page (docs/design/spec/navigation-and-layout.md §3): the list fills
 * the main column and the chosen row's detail stays beside it at 344px. Below
 * 1081px the detail becomes a sheet that rises when a row is opened.
 */
export function ListDetail({
  children,
  detail,
  detailLabel,
  open,
  onClose,
  closeLabel,
  closable = false,
}: {
  children: ReactNode;
  /** Null hides the column: nothing is listed yet. */
  detail: ReactNode;
  detailLabel: string;
  /** Narrow screens: whether the sheet is up. Wide screens always show the detail. */
  open: boolean;
  onClose: () => void;
  closeLabel: string;
  /** Wide screens offer to close it too: the detail is something one asked for, not the page's other half. */
  closable?: boolean;
}) {
  // A sheet covers the list, so back and Escape put it away; beside the list it
  // is part of the page, and only one that was asked for closes on Escape.
  const box = useRef<HTMLElement>(null);
  const sheet = useMediaQuery("(max-width: 1080px)");
  const dismiss = useOverlay({ open: open && Boolean(detail) && (sheet || closable), onClose, box, back: sheet, keeps: true });
  return (
    <div className="dt-list-page" data-detail={detail ? "" : undefined}>
      <div className="min-h-0 min-w-0 overflow-y-auto" data-feature-page>{children}</div>
      {detail ? (
        <>
          <div aria-hidden="true" className="dt-sheet-mask" data-open={open || undefined} onClick={dismiss} />
          <aside ref={box} aria-label={detailLabel} className="dt-detail" data-open={open || undefined} data-closable={closable || undefined}>
            <button type="button" onClick={dismiss} aria-label={closeLabel} className="dt-detail-close">
              <X size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
            {detail}
          </aside>
        </>
      ) : null}
    </div>
  );
}

/** Title row of a detail: name, one line of context, the main action below. */
export function DetailHead({ title, meta, children }: { title: ReactNode; meta?: ReactNode; children?: ReactNode }) {
  // The row being read is what a question from the tutor drawer is about.
  useTutorFocus(typeof title === "string" ? title : null, typeof meta === "string" ? meta : undefined);
  return (
    <header className="dt-detail-head">
      <h2 className="pr-8 text-[17px] font-semibold leading-snug">{title}</h2>
      {meta ? <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">{meta}</p> : null}
      {children ? <div className="mt-3 flex flex-wrap gap-2">{children}</div> : null}
    </header>
  );
}

export function DetailSection({ title, note, children }: { title: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-[var(--border-soft)] px-5 py-4 last:border-b-0">
      <h3 className="mb-2.5 flex items-center justify-between gap-2 text-[13px] font-semibold">
        {title}
        {note ? <small className="text-[12px] font-normal text-[var(--muted-foreground)]">{note}</small> : null}
      </h3>
      {children}
    </section>
  );
}
