"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "./styles";
import Tooltip from "./Tooltip";

export interface StackSeries {
  key: string;
  label: string;
  /** A CSS colour from the chart tokens (DESIGN.md "Colors"). */
  color: string;
}

export interface StackRow {
  key: string;
  /** Under the column. */
  label: string;
  /** In the tooltip and for screen readers. */
  full: string;
  values: Record<string, number>;
  /** The column that is today. */
  now?: boolean;
}

function niceStep(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value || 1));
  return [1, 2, 5, 10].map((times) => times * power).find((step) => step >= value) ?? power;
}

/**
 * Stacked columns over time (prototype `DT.stack`): one value axis, a legend
 * that hides a series on click (Shift keeps only it), and a tooltip with every
 * part on hover or arrow keys. A column can lead to what it is made of (`onPick`).
 * The same numbers are in a table for screen readers.
 */
export function StackChart({
  label,
  series,
  rows,
  format,
  hint,
  onPick,
  pickHint,
}: {
  label: string;
  series: readonly StackSeries[];
  rows: readonly StackRow[];
  /** A value with its unit, for the tooltip: "25 min". */
  format: (value: number) => string;
  /** Tooltip of the legend buttons. */
  hint: string;
  onPick?: (row: StackRow) => void;
  /** What choosing a column does, said in its tooltip. */
  pickHint?: string;
}) {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [at, setAt] = useState<number | null>(null);
  const shown = series.filter((item) => !hidden.has(item.key));
  const total = (row: StackRow) => shown.reduce((sum, item) => sum + (row.values[item.key] ?? 0), 0);
  const peak = Math.max(1, ...rows.map(total));
  const step = Math.max(1, niceStep(peak / 4));
  const ticks = Math.max(2, Math.ceil(peak / step));
  const max = step * ticks;
  const every = rows.length > 20 ? Math.ceil(rows.length / 8) : rows.length > 14 ? 2 : 1;

  const pick = (key: string, only: boolean) => setHidden((previous) => {
    if (only) {
      const solo = previous.size === series.length - 1 && !previous.has(key);
      return new Set(solo ? [] : series.filter((item) => item.key !== key).map((item) => item.key));
    }
    const next = new Set(previous);
    if (!next.delete(key)) next.add(key);
    return next;
  });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = ((at ?? 0) + move + rows.length) % rows.length;
    setAt(next);
    event.currentTarget.querySelectorAll<HTMLElement>("[data-column]")[next]?.focus();
  };
  // A finger has no hover: the first tap on a column shows its numbers, the next one goes on.
  const touch = useRef(false);
  const tapped = useRef(-1);
  const active = at === null || !shown.length ? null : rows[at];

  return (
    <figure aria-label={label} className="dt-chart">
      <div className="dt-chart-legend">
        {series.map((item) => (
          <Tooltip key={item.key} label={hint}>
            <button type="button" aria-pressed={!hidden.has(item.key)} onClick={(event) => pick(item.key, event.shiftKey)}>
              <i aria-hidden="true" style={{ background: item.color }} />{item.label}
            </button>
          </Tooltip>
        ))}
      </div>
      <div className="dt-chart-box" onPointerLeave={(event) => { if (event.pointerType !== "touch") setAt(null); }}>
        <div aria-hidden="true" className="dt-chart-grid">
          {Array.from({ length: ticks + 1 }, (_, index) => (
            <span key={index} style={{ bottom: `${(index / ticks) * 100}%` }}><em>{step * index}</em></span>
          ))}
        </div>
        <div className="dt-chart-columns" onKeyDown={onKeyDown}>
          {rows.map((row, index) => (
            <button key={row.key} type="button" data-column data-on={at === index || undefined} tabIndex={index === (at ?? 0) ? 0 : -1}
              aria-label={`${row.full}: ${format(total(row))}`}
              data-pick={onPick ? "" : undefined}
              onClick={onPick ? () => {
                if (touch.current && tapped.current !== index) {
                  tapped.current = index;
                  setAt(index);
                } else onPick(row);
              } : undefined}
              onPointerDown={(event) => { touch.current = event.pointerType === "touch"; }}
              onPointerEnter={() => setAt(index)} onFocus={() => setAt(index)} onBlur={() => setAt(null)}>
              <span className="dt-chart-stack" style={{ animationDelay: `${Math.min(index, 8) * 18}ms` }}>
                {[...shown].reverse().map((item) => {
                  const value = row.values[item.key] ?? 0;
                  return value ? <i key={item.key} style={{ height: `${(value / max) * 100}%`, background: item.color }} /> : null;
                })}
              </span>
              <small className={cn(row.now && "font-semibold text-[var(--foreground)]")}>{(rows.length - 1 - index) % every === 0 ? row.label : ""}</small>
            </button>
          ))}
        </div>
        {shown.length ? null : (
          <p className="absolute inset-0 grid place-items-center px-12 text-center text-[13px] text-[var(--muted-foreground)]">
            <span>{t("Every part is hidden.")} <button type="button" className="dt-link" onClick={() => setHidden(new Set())}>{t("Show them all")}</button></span>
          </p>
        )}
        {active && at !== null ? (
          <div role="presentation" className="dt-chart-tip" style={at < rows.length / 2 ? { left: `calc(44px + (100% - 44px) * ${(at + 1) / rows.length} + 6px)` } : { right: `calc((100% - 44px) * ${(rows.length - at) / rows.length} + 6px)` }}>
            <p><span>{active.full}</span><b>{format(total(active))}</b></p>
            {shown.map((item) => (
              <div key={item.key}><i style={{ background: item.color }} /><span>{item.label}</span><b>{format(active.values[item.key] ?? 0)}</b></div>
            ))}
            {onPick && pickHint ? <p className="!mb-0 mt-1.5">{pickHint}</p> : null}
          </div>
        ) : null}
      </div>
      {/* A table takes the width of its words even when hidden; the box around it is what stays 1px. */}
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><td />{series.map((item) => <th key={item.key} scope="col">{item.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}><th scope="row">{row.full}</th>{series.map((item) => <td key={item.key}>{format(row.values[item.key] ?? 0)}</td>)}</tr>
          ))}
        </tbody>
      </table></div>
    </figure>
  );
}
