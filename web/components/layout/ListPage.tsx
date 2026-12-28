"use client";

import { SearchX } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LearningEmptyState, LearningErrorState, LearningSkeleton } from "@/components/learning/LearningShell";
import { DataTable, type DataTableProps } from "@/shared/ui/DataTable";
import { useAddressState } from "@/shared/ui/address-state";
import { FilterBar, matches, type FilterField } from "@/shared/ui/FilterBar";
import { ListDetail } from "@/shared/ui/ListDetail";
import { useTableView } from "@/shared/ui/table-view";
import { PageContainer, PageHeader } from "./FeaturePage";

export interface ListFilter<Row> extends FilterField {
  test: (row: Row, value: string) => boolean;
}

/**
 * A list page in full (docs/design/spec/navigation-and-layout.md §3): title
 * row, filters, page and order kept in the address, one table, the chosen row's
 * detail beside it — always a row of the page in view — and the states around them (loading, failed, nothing yet, nothing
 * matches). Pages bring their rows, columns and detail; they do not lay out.
 */
export function ListPage<Row>({
  title,
  titleId,
  headingTour,
  meta,
  action,
  header,
  top,
  toolbar,
  filters = [],
  search,
  loading = false,
  error,
  onRetry,
  empty,
  detail,
  detailLabel,
  below,
  initialKey,
  onChoose,
  rows,
  rowKey,
  ...table
}: Omit<DataTableProps<Row>, "selectedKey" | "onSelect" | "loading" | "view" | "paging"> & {
  title?: ReactNode;
  /** Replaces the title row, for an area whose pages share one (the administration). */
  header?: ReactNode;
  titleId?: string;
  headingTour?: string;
  meta?: ReactNode;
  action?: ReactNode;
  /** Between the title and the filters: a notice, a failed part. */
  top?: ReactNode;
  /** At the end of the filter row. */
  toolbar?: ReactNode;
  filters?: readonly ListFilter<Row>[];
  search?: { placeholder: string; text: (row: Row) => (string | null | undefined)[] };
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Nothing listed at all. */
  empty: { title: ReactNode; description?: ReactNode; icon?: ReactNode; action?: ReactNode };
  detail?: (row: Row) => ReactNode;
  detailLabel?: string;
  /** Under the table: what does not fit a row. */
  below?: ReactNode;
  /** Chosen to begin with, e.g. the one a link names. */
  initialKey?: string | null;
  onChoose?: (row: Row) => void;
}) {
  const { t } = useTranslation();
  const keys = useMemo(() => ["q", ...filters.map((filter) => filter.key)], [filters]);
  const [values, setValues] = useAddressState(keys);
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState(Boolean(initialKey));
  const [named, setNamed] = useState(initialKey);
  if (named !== initialKey) {
    setNamed(initialKey);
    setChosen(null);
    setOpen(Boolean(initialKey));
  }

  const shown = useMemo(
    () => rows.filter((row) =>
      filters.every((filter) => !values[filter.key] || filter.test(row, values[filter.key]))
      && (!search || !values.q || matches(values.q, ...search.text(row)))),
    [filters, rows, search, values],
  );
  const view = useTableView({ storageKey: table.storageKey, rows: shown, rowKey, columns: table.columns, group: table.group, address: true, wanted: initialKey });
  const wanted = chosen ?? initialKey;
  const current = view.shown.find((row) => rowKey(row) === wanted) ?? view.shown[0];
  const close = useCallback(() => setOpen(false), []);
  const conditions = keys.some((key) => values[key]);

  return (
    <ListDetail
      open={open}
      onClose={close}
      closeLabel={t("Close") as string}
      detailLabel={detailLabel ?? (t("Details") as string)}
      detail={detail && !loading && current ? <div key={rowKey(current)} className="dt-change">{detail(current)}</div> : null}
    >
      <PageContainer>
        {header ?? <PageHeader title={title} titleId={titleId} headingTour={headingTour} meta={meta} action={action} />}
        {top}
        {error ? <LearningErrorState message={error} onRetry={onRetry} /> : null}
        {loading ? (
          <LearningSkeleton count={5} />
        ) : rows.length === 0 ? (
          error ? null : <LearningEmptyState {...empty} />
        ) : (
          <>
            {filters.some((filter) => filter.options.length) || search || toolbar ? (
              <FilterBar fields={filters} values={values} onChange={(next, options) => setValues(next as Partial<Record<string, string>>, options)}
                search={search ? { key: "q", placeholder: search.placeholder } : undefined}>
                {toolbar}
              </FilterBar>
            ) : null}
            {shown.length ? (
              <DataTable {...table} view={view} rows={shown} rowKey={rowKey} selectedKey={detail && current ? rowKey(current) : null}
                onSelect={detail || onChoose ? (row) => {
                  setChosen(rowKey(row));
                  setOpen(true);
                  onChoose?.(row);
                } : undefined} />
            ) : (
              <LearningEmptyState
                icon={<SearchX size={20} strokeWidth={1.8} aria-hidden="true" />}
                title={t("Nothing matches these conditions.")}
                description={t("Remove a condition or two, or search for something else.")}
                action={conditions ? (
                  <button type="button" className="dt-link" onClick={() => setValues(Object.fromEntries(keys.map((key) => [key, ""])))}>{t("Clear all")}</button>
                ) : undefined}
              />
            )}
          </>
        )}
        {below}
      </PageContainer>
    </ListDetail>
  );
}
