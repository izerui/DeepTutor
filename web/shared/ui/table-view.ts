"use client";

import { useEffect, useMemo, useState } from "react";

import { browserStorage } from "@/shared/storage";
import { useAddressState } from "./address-state";
import type { Column, DataTableProps } from "./DataTable";

export const SIZES = [10, 20, 50];
export type Sort = { key: string; direction: "ascending" | "descending" } | null;

/** What of a list is on screen. One answer, shared by the table and whatever stands beside it. */
export interface TableView<Row> {
  /** Every row, sorted or grouped. */
  ordered: Row[];
  /** The page one is looking at. */
  shown: Row[];
  page: number;
  pages: number;
  size: number;
  sort: Sort;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  /** Descending, ascending, back to the given order. */
  cycle: (key: string) => void;
}

function rememberedSize(key: string): number {
  try {
    const value = Number(browserStorage.readRaw("local", `deeptutor.table.${key}.size`));
    return SIZES.includes(value) ? value : 20;
  } catch {
    return 20;
  }
}

function parseSort(text: string): Sort {
  const [key, direction] = text.split(":");
  return key && (direction === "asc" || direction === "desc") ? { key, direction: direction === "asc" ? "ascending" : "descending" } : null;
}

function order<Row>(rows: readonly Row[], columns: readonly Column<Row>[], sort: Sort, group: DataTableProps<Row>["group"]): Row[] {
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
}

/**
 * Sorting and paging of a list whose rows are all here. `address` keeps the
 * page and the order in the address, for the list that is its page's subject;
 * `wanted` is a row a link names: the list opens on the page that holds it.
 */
export function useTableView<Row>({ storageKey, rows, rowKey, columns, group, address = false, wanted }: Pick<DataTableProps<Row>, "storageKey" | "rows" | "rowKey" | "columns" | "group"> & {
  address?: boolean;
  wanted?: string | null;
}): TableView<Row> {
  const [kept, keep] = useAddressState(["page", "sort"]);
  const [local, setLocal] = useState({ page: "", sort: "" });
  const place = address ? kept : local;
  // An order the address names for another tab's columns is no order here.
  const sortable = columns.some((column) => column.sort && column.key === place.sort.split(":")[0]);
  const sort = useMemo(() => (sortable ? parseSort(place.sort) : null), [place.sort, sortable]);
  const [size, setSizeState] = useState(20);
  // Read after mount: the server cannot know it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSizeState(rememberedSize(storageKey)));
    return () => cancelAnimationFrame(frame);
  }, [storageKey]);

  const ordered = useMemo(() => order(rows, columns, sort, group), [columns, group, rows, sort]);
  const pages = Math.max(1, Math.ceil(ordered.length / size));
  const at = wanted ? ordered.findIndex((row) => rowKey(row) === wanted) : -1;
  const asked = Number(place.page) || (at >= 0 ? Math.floor(at / size) + 1 : 1);
  const page = Math.min(Math.max(1, Math.trunc(asked)), pages);

  const go = (next: Partial<typeof local>) => {
    // Page one is what no page means — unless a link's row would then decide.
    const said = next.page === "1" && !wanted ? { ...next, page: "" } : next;
    if (address) keep(said);
    else setLocal((now) => ({ ...now, ...said }));
  };
  return {
    ordered,
    shown: ordered.slice((page - 1) * size, page * size),
    page,
    pages,
    size,
    sort,
    setPage: (next) => go({ page: String(next) }),
    setSize: (next) => {
      setSizeState(next);
      go({ page: "1" });
      try {
        browserStorage.writeRaw("local", `deeptutor.table.${storageKey}.size`, String(next));
      } catch {
        /* Without storage the choice lasts for this visit. */
      }
    },
    cycle: (key) => {
      const direction = sort?.key !== key ? "desc" : sort.direction === "descending" ? "asc" : "";
      go({ page: "1", sort: direction && `${key}:${direction}` });
    },
  };
}
