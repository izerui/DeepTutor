"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

/* ── Conditions in the address ─────────────────────────────────────────── */

const CHANGED = "deeptutor:address";
function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(CHANGED, notify);
  };
}

/**
 * A list's conditions, kept in the address so a reload, a shared link and the
 * back button all restore them. Only the keys given are touched. Choosing
 * something is one step back; typing in the search box is not.
 */
export function useAddressState<Key extends string>(keys: readonly Key[]) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const list = keys.join("|");
  const values = useMemo(() => {
    const params = new URLSearchParams(search);
    return Object.fromEntries(list.split("|").map((key) => [key, params.get(key) ?? ""])) as Record<Key, string>;
  }, [list, search]);
  const set = useCallback((next: Partial<Record<Key, string>>, options?: { replace?: boolean }) => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(next) as [string, string | undefined][]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href === window.location.href) return;
    window.history[options?.replace ? "replaceState" : "pushState"](window.history.state, "", url);
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  return [values, set] as const;
}

/* ── The row of filters ────────────────────────────────────────────────── */

export interface FilterField {
  key: string;
  /** Names the condition on its chip and to assistive technology. */
  label: string;
  /** The "no condition" choice, e.g. "All subjects". */
  any: string;
  options: readonly { value: string; label: string }[];
  /** Kept behind "More filters". */
  more?: boolean;
}

export function FilterBar({
  fields = [],
  values,
  onChange,
  search,
  children,
}: {
  fields?: readonly FilterField[];
  values: Record<string, string>;
  onChange: (next: Record<string, string>, options?: { replace?: boolean }) => void;
  /** The search box: its key and what it looks through. */
  search?: { key: string; placeholder: string };
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const usable = fields.filter((field) => field.options.length > 0);
  const front = usable.filter((field) => !field.more);
  const back = usable.filter((field) => field.more);
  const set = usable.filter((field) => values[field.key]);
  const query = search ? values[search.key] ?? "" : "";
  const [words, setWords] = useState(query);
  const [seen, setSeen] = useState(query);
  if (seen !== query) {
    setSeen(query);
    if (query !== words.trim()) setWords(query);
  }
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  // Narrow while typing, after a pause; an input method finishes composing first.
  const composing = useRef(false);
  const [composed, setComposed] = useState(0);
  const key = search?.key;
  useEffect(() => {
    if (!key || composing.current || words.trim() === query) return;
    const timer = window.setTimeout(() => latest.current({ [key]: words.trim() }, { replace: true }), 200);
    return () => window.clearTimeout(timer);
  }, [words, query, key, composed]);
  const select = (field: FilterField) => (
    <select key={field.key} aria-label={field.label} value={values[field.key] ?? ""} data-set={values[field.key] ? "" : undefined}
      onChange={(event) => onChange({ [field.key]: event.target.value })}
      className="dt-filter h-9 max-w-[220px] rounded-sm border bg-[var(--card)] px-3 text-[14px]">
      <option value="">{field.any}</option>
      {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
  if (!usable.length && !search && !children) return null;
  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-2">
        {front.map(select)}
        {search ? (
          <label className="dt-filter-search">
            <Search size={16} strokeWidth={1.8} aria-hidden="true" />
            <input type="search" value={words} placeholder={search.placeholder} aria-label={search.placeholder}
              onChange={(event) => setWords(event.target.value)}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={() => { composing.current = false; setComposed((n) => n + 1); }} />
          </label>
        ) : null}
        {back.length ? (
          <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] font-medium shadow-[var(--shadow-control)] transition-colors hover:border-[var(--border-hover)] aria-expanded:bg-[var(--muted)]">
            <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />
            {t("More filters")}
            {back.some((field) => values[field.key]) ? <span className="min-w-5 rounded-full bg-[var(--primary)] px-1.5 text-center text-[12px] font-semibold leading-5 text-[var(--primary-foreground)]">{back.filter((field) => values[field.key]).length}</span> : null}
          </button>
        ) : null}
        {children}
      </div>
      {open && back.length ? (
        <div className="dt-popover-in mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-4 py-3.5 shadow-[var(--shadow-card)]">
          {back.map((field) => (
            <div key={field.key} className="grid gap-1.5 text-[12px] font-medium text-[var(--muted-foreground)]">
              <span aria-hidden="true">{field.label}</span>
              {select(field)}
            </div>
          ))}
        </div>
      ) : null}
      {set.length || query ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {set.map((field) => (
            <Chip key={field.key} label={field.label} value={field.options.find((option) => option.value === values[field.key])?.label ?? values[field.key]} onRemove={() => onChange({ [field.key]: "" })} />
          ))}
          {query && search ? <Chip label={t("Search") as string} value={query} onRemove={() => { setWords(""); onChange({ [search.key]: "" }); }} /> : null}
          <button type="button" className="h-[30px] rounded-tag px-2 text-[13px] font-medium text-[var(--primary)] hover:bg-[var(--accent)]"
            onClick={() => {
              setWords("");
              onChange(Object.fromEntries([...set.map((field) => [field.key, ""]), ...(search ? [[search.key, ""]] : [])]));
            }}>
            {t("Clear all")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Chip({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <span className="dt-popover-in inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] pl-3 pr-1 text-[13px]">
      <span className="text-[var(--muted-foreground)]">{label}</span>
      {value}
      <button type="button" aria-label={t("Remove filter {{name}}", { name: value }) as string} onClick={onRemove}
        className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}

/** Whether any of the texts contains every word typed. */
export function matches(query: string, ...texts: (string | null | undefined)[]): boolean {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const body = texts.filter(Boolean).join(" ").toLocaleLowerCase();
  return words.every((word) => body.includes(word));
}
