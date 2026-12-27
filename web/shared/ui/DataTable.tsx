"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { browserStorage } from "@/shared/storage";
import { cn } from "./styles";

/**
 * The list page's table (docs/design/prototype, any list): click a header to
 * sort (descending, ascending, back to the given order), ↑ ↓ to move between
 * rows, tick rows to act on several at once, real pages whose size is
 * remembered per table. On a phone each row becomes a two-line card.
 */
export interface Column<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Sortable by this value; empty values always go last. */
  sort?: (row: Row) => string | number | null | undefined;
  align?: "right";
  className?: string;
  /** Leaves the table when it gets narrow: below 1280px ("xl") or 1024px ("lg"). */
  hideBelow?: "lg" | "xl";
  /** Where it goes on a phone card; the first column is always the card's title. Default: not shown. */
  phone?: "second" | "end";
}

export interface DataTableProps<Row> {
  /** Accessible name, and the key its page size is remembered under. */
  label: string;
  storageKey: string;
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  columns: readonly Column<Row>[];
  /** Splits rows under quiet heading rows, in the order the groups first appear. Off while sorted. */
  group?: { of: (row: Row) => string; header: (key: string, rows: readonly Row[]) => ReactNode };
  selectedKey?: string | null;
  onSelect?: (row: Row) => void;
  /** Double click or Enter on the chosen row. */
  onOpen?: (row: Row) => void;
  /** Tick boxes, with what can be done to the ticked rows. */
  bulk?: { actions: (rows: Row[], clear: () => void) => ReactNode; disabled?: (row: Row) => boolean };
  /** Marks a row that just changed; it flashes once. */
  flashKey?: string | null;
  note?: ReactNode;
  /** The server pages this list: the rows given are one page, shown whole. Sorting then belongs to the server too. */
  paging?: { page: number; pages: number; total: number; onPage: (page: number) => void };
  loading?: boolean;
  rowTestId?: string;
  className?: string;
}

const SIZES = [10, 20, 50];
type Sort = { key: string; direction: "ascending" | "descending" } | null;

function rememberedSize(key: string): number {
  try {
    const value = Number(browserStorage.readRaw("local", `deeptutor.table.${key}.size`));
    return SIZES.includes(value) ? value : 20;
  } catch {
    return 20;
  }
}

export function DataTable<Row>({
  label, storageKey, rows, rowKey, columns, group, selectedKey, onSelect, onOpen, bulk, flashKey, note, paging, loading = false, rowTestId, className,
}: DataTableProps<Row>) {
  const { t } = useTranslation();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<Sort>(null);
  const [size, setSize] = useState(20);
  const [page, setPage] = useState(1);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set());
  // Read after mount: the server cannot know it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSize(rememberedSize(storageKey)));
    return () => cancelAnimationFrame(frame);
  }, [storageKey]);

  const ordered = useMemo(() => {
    const read = columns.find((column) => column.key === sort?.key)?.sort;
    if (!sort || !read) {
      if (!group) return [...rows];
      const keys = [...new Set(rows.map(group.of))];
      return keys.flatMap((key) => rows.filter((row) => group.of(row) === key));
    }
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    const factor = sort.direction === "ascending" ? 1 : -1;
    return rows
      .map((row) => ({ row, value: read(row) }))
      .sort((a, b) => {
        const none = Number(a.value == null || a.value === "") - Number(b.value == null || b.value === "");
        if (none || a.value == null || b.value == null) return none;
        return factor * (typeof a.value === "number" && typeof b.value === "number" ? a.value - b.value : collator.compare(String(a.value), String(b.value)));
      })
      .map(({ row }) => row);
  }, [columns, group, rows, sort]);

  const pages = paging?.pages ?? Math.max(1, Math.ceil(ordered.length / size));
  const current = paging?.page ?? Math.min(page, pages);
  const shown = paging ? ordered : ordered.slice((current - 1) * size, current * size);
  const total = paging?.total ?? ordered.length;
  const picked = ordered.filter((row) => ticked.has(rowKey(row)));
  const clear = () => setTicked(new Set());
  const canTick = (row: Row) => !bulk?.disabled?.(row);
  const tickable = shown.filter(canTick);
  const allTicked = tickable.length > 0 && tickable.every((row) => ticked.has(rowKey(row)));
  const grouped = Boolean(group) && !sort;

  const cycle = (key: string) => {
    setPage(1);
    setSort((now) => (now?.key !== key ? { key, direction: "descending" } : now.direction === "descending" ? { key, direction: "ascending" } : null));
  };
  const toggle = (keys: string[], on: boolean) =>
    setTicked((now) => {
      const next = new Set(now);
      for (const key of keys) {
        if (on) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  const focusRow = (key: string) => {
    for (const row of root.current?.querySelectorAll<HTMLElement>("tr[data-row]") ?? []) if (row.dataset.row === key) row.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: Row) => {
    if (event.target !== event.currentTarget) return;
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) {
      const next = shown[shown.indexOf(row) + step];
      event.preventDefault();
      if (!next) return;
      onSelect?.(next);
      focusRow(rowKey(next));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (onOpen && selectedKey === rowKey(row)) onOpen(row);
      else onSelect?.(row);
    } else if (event.key === " ") {
      event.preventDefault();
      if (bulk && canTick(row)) toggle([rowKey(row)], !ticked.has(rowKey(row)));
      else onSelect?.(row);
    }
  };
  const span = columns.length + (bulk ? 1 : 0);
  const hide = (column: Column<Row>) => (column.hideBelow === "xl" ? "max-xl:hidden" : column.hideBelow === "lg" ? "max-lg:hidden" : "");

  return (
    <div ref={root} className={cn("dt-table-box", className)}>
      {bulk && picked.length ? (
        <div className="dt-bulk" role="region" aria-label={t("Selected rows") as string}>
          <b className="font-semibold">{t("{{count}} selected", { count: picked.length })}</b>
          {bulk.actions(picked, clear)}
          <button type="button" className="dt-link ml-auto" onClick={clear}>{t("Clear selection")}</button>
        </div>
      ) : null}
      <table className="dt-table dt-table-cards" aria-label={label} aria-busy={loading || undefined}>
        <thead>
          <tr>
            {bulk ? (
              <th scope="col" className="w-10 !pr-0">
                <input type="checkbox" aria-label={t("Select every row on this page") as string} checked={allTicked}
                  ref={(box) => { if (box) box.indeterminate = !allTicked && tickable.some((row) => ticked.has(rowKey(row))); }}
                  onChange={(event) => toggle(tickable.map(rowKey), event.target.checked)} />
              </th>
            ) : null}
            {columns.map((column) => {
              const active = sort?.key === column.key ? sort.direction : undefined;
              const Icon = active === "descending" ? ArrowDown : active === "ascending" ? ArrowUp : ChevronsUpDown;
              return (
                <th key={column.key} scope="col" aria-sort={active} className={cn(column.align === "right" && "!text-right", hide(column), column.className)}>
                  {column.sort && !(paging && paging.pages > 1) ? (
                    <button type="button" onClick={() => cycle(column.key)} className="dt-sort" data-active={active ? "" : undefined}>
                      {column.header}
                      <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  ) : column.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, index) => {
            const key = rowKey(row);
            const heading = grouped && group && (index === 0 || group.of(shown[index - 1]) !== group.of(row)) ? group.of(row) : null;
            return (
              <Fragment key={key}>
                {heading !== null && group ? (
                  <tr data-group=""><td colSpan={span}>{group.header(heading, ordered.filter((item) => group.of(item) === heading))}</td></tr>
                ) : null}
                <tr
                  data-row={key}
                  data-testid={rowTestId}
                  data-selected={selectedKey === key || undefined}
                  data-ticked={ticked.has(key) || undefined}
                  data-flash={flashKey === key || undefined}
                  aria-selected={onSelect ? selectedKey === key : undefined}
                  tabIndex={onSelect ? 0 : undefined}
                  className={onSelect ? "cursor-pointer" : undefined}
                  onClick={(event) => {
                    // Controls inside a row do their own thing.
                    if ((event.target as HTMLElement).closest("a, button, input, select, label, [role=menu]")) return;
                    onSelect?.(row);
                  }}
                  onDoubleClick={(event) => {
                    if (!(event.target as HTMLElement).closest("a, button, input, select, label")) onOpen?.(row);
                  }}
                  onKeyDown={onSelect ? (event) => onKeyDown(event, row) : undefined}
                >
                  {bulk ? (
                    <td className="w-10 !pr-0" data-phone="tick">
                      <input type="checkbox" aria-label={t("Select this row") as string} disabled={!canTick(row)} checked={ticked.has(key)}
                        onChange={(event) => toggle([key], event.target.checked)} />
                    </td>
                  ) : null}
                  {columns.map((column, position) => (
                    <td key={column.key} data-phone={position === 0 ? "main" : column.phone} className={cn(column.align === "right" && "!text-right", hide(column), column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <div className="dt-table-foot">
        <span id={`${id}-total`}>{t("{{count}} in total", { count: total })}</span>
        {onSelect ? <span className="max-xl:hidden"><kbd>↑</kbd> <kbd>↓</kbd> {t("to move")}</span> : null}
        {note ? <span className="min-w-0 flex-1 max-md:hidden">{note}</span> : null}
        <span className="ml-auto flex items-center gap-3">
          {!paging && ordered.length > SIZES[0] ? (
            <label className="flex items-center gap-1.5 max-sm:hidden">
              {t("Rows per page")}
              <select value={size} className="h-8 rounded-sm border border-[var(--border)] bg-[var(--card)] pl-2.5 text-[13px]"
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setSize(next);
                  setPage(1);
                  try {
                    browserStorage.writeRaw("local", `deeptutor.table.${storageKey}.size`, String(next));
                  } catch {
                    /* Without storage the choice lasts for this visit. */
                  }
                }}>
                {SIZES.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          ) : null}
          {pages > 1 ? <Pager page={current} pages={pages} onPage={paging?.onPage ?? setPage} /> : null}
        </span>
      </div>
    </div>
  );
}

/** First, last and the pages around the current one. */
function near(page: number, pages: number): (number | "gap")[] {
  const list = [...new Set([1, page - 1, page, page + 1, pages])].filter((value) => value >= 1 && value <= pages).sort((a, b) => a - b);
  return list.flatMap((value, index) => (index && value - list[index - 1] > 1 ? ["gap" as const, value] : [value]));
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("Pages") as string} className="dt-pager">
      <button type="button" data-step="" aria-label={t("Previous page") as string} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={14} aria-hidden="true" /></button>
      <span className="contents max-sm:hidden">
        {near(page, pages).map((value, index) => value === "gap"
          ? <i key={`gap-${index}`} aria-hidden="true">…</i>
          : <button key={value} type="button" aria-current={value === page ? "page" : undefined} onClick={() => onPage(value)}>{value}</button>)}
      </span>
      <span className="px-2 sm:hidden">{page} / {pages}</span>
      <button type="button" data-step="" aria-label={t("Next page") as string} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={14} aria-hidden="true" /></button>
    </nav>
  );
}

/** A name over one quiet line, the first cell of nearly every table. */
export function NameCell({ title, detail, icon }: { title: ReactNode; detail?: ReactNode; icon?: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {icon}
      <span className="min-w-0">
        <span className="line-clamp-2 break-words font-medium">{title}</span>
        {detail ? <span className="line-clamp-1 text-[12px] text-[var(--muted-foreground)]">{detail}</span> : null}
      </span>
    </span>
  );
}

/** Progress as a bar and its number. */
export function ProgressCell({ value, label }: { value?: number | null; label?: ReactNode }) {
  if (value == null) return <span className="text-[var(--muted-foreground)]">—</span>;
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-[var(--muted)]"><span className="dt-grow-x block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} /></span>
      <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{label ?? `${percent}%`}</span>
    </span>
  );
}
