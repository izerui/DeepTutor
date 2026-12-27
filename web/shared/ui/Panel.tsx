import type { ComponentPropsWithoutRef, ReactNode } from "react";
import RollingNumber from "./RollingNumber";
import { cn } from "./styles";

/**
 * The building blocks of a page (DESIGN.md「Layout」「Components」): panels on
 * the canvas, a readout strip, and the two page shapes — a board (main column
 * plus a rail of short panels) and a list with the chosen row's detail beside it.
 */

export function Panel({
  title,
  note,
  action,
  flush = false,
  headingId,
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<"section">, "title"> & {
  title?: ReactNode;
  /** Quiet text after the title: a count, a range. */
  note?: ReactNode;
  /** One link or small button at the end of the title row. */
  action?: ReactNode;
  /** The body runs edge to edge (a table, a list with its own padding). */
  flush?: boolean;
  headingId?: string;
}) {
  return (
    <section aria-labelledby={title && headingId ? headingId : undefined} {...props} className={cn("dt-panel", className)}>
      {title ? (
        <div className="dt-panel-head">
          <h2 id={headingId} className="min-w-0 text-[15px] font-semibold text-[var(--foreground)]">
            {title}
            {note ? <span className="ml-2 text-[13px] font-normal text-[var(--muted-foreground)]">{note}</span> : null}
          </h2>
          {action}
        </div>
      ) : null}
      {flush ? children : <div className="dt-panel-body">{children}</div>}
    </section>
  );
}

export interface ReadoutCell {
  key: string;
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  detail?: ReactNode;
  /** A word instead of a number: smaller type, may be cut short. */
  text?: boolean;
}

/** Numbers that answer "how am I doing", on one panel split by thin lines. */
export function Readout({ cells, loading = false, className }: { cells: readonly ReadoutCell[]; loading?: boolean; className?: string }) {
  return (
    <dl className={cn("dt-readout", className)} aria-busy={loading || undefined}>
      {cells.map((cell) => (
        <div key={cell.key} className="dt-stat">
          <dt>{cell.label}</dt>
          <dd className={cell.text ? "dt-readout-text" : "dt-readout-value"}>
            {loading ? <span className="dt-sk h-5 w-16" /> : <>{cell.text ? cell.value : <RollingNumber value={cell.value} />}{cell.unit ? <small>{cell.unit}</small> : null}</>}
          </dd>
          {cell.detail || loading ? (
            <dd className="dt-readout-detail">{loading ? <span className="dt-sk h-2.5 w-24" /> : cell.detail}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

/** Main column with a 320px rail of panels; the rail drops below it when the page narrows. */
export function Board({ children, rail, railLabel }: { children: ReactNode; rail: ReactNode; railLabel: string }) {
  return (
    <div className="dt-board">
      <div className="min-w-0">{children}</div>
      <aside aria-label={railLabel} className="min-w-0">{rail}</aside>
    </div>
  );
}
