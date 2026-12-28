"use client";

import { Compass, Heart, Plus, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { actionClass, primaryClass } from "@/components/common/form-styles";
import { UnderTabs } from "@/components/layout/AreaTabs";
import { PageContainer, PageHeader, pageActionClass, SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { LearningEmptyState, LearningSkeleton } from "@/components/learning/LearningShell";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { runBatch } from "@/lib/batch";
import { CATALOG_KINDS, joinItem, marketQueryString, searchMarket, setFavorite, type CatalogEntry, type MarketPage, type MarketQuery, type SortOrder } from "@/lib/catalog-api";
import { notify } from "@/lib/notifications";
import { rememberRow, returnedRow } from "@/lib/return-place";
import { Button } from "@/shared/ui/Button";
import { DataTable } from "@/shared/ui/DataTable";

import { ListDetail } from "@/shared/ui/ListDetail";
import { catalogError, itemHref, kindLabel } from "./catalog-format";
import { ActiveFilters, FacetSidebar } from "./FacetSidebar";
import { FeaturedRows, useFeatured } from "./FeaturedRows";
import { MarketDetail } from "./MarketDetail";
import { marketColumns } from "./market-columns";
import { clearConditions, FACET_KEYS, hasConditions, parseMarketQuery } from "./market-query";
import { subjectLabel, useTaxonomy } from "./useTaxonomy";

/**
 * The learning market (docs/design/prototype/market.html): kinds as tabs, sort,
 * filters and search on one row, the list, and the chosen item's introduction
 * beside it. Every condition lives in the address.
 */
export default function MarketBrowser() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname() || "/market";
  const params = useSearchParams();
  const queryKey = params?.toString() ?? "";
  const query = useMemo(() => parseMarketQuery(new URLSearchParams(queryKey)), [queryKey]);
  const { taxonomy, index, nameOf, classificationOf, language } = useTaxonomy();
  const auth = useAuthStatus();
  const subjectNameOf = (id: string) => subjectLabel(id, index, language, (query.stage ?? []).length !== 1);
  // The newest answer, and the address it answers; older answers stay shown while loading.
  const [answer, setAnswer] = useState<{ key: string; result: MarketPage | null; error: string } | null>(null);
  // Bumped after joining or leaving from the detail, so the row's state follows.
  const [reads, setReads] = useState(0);
  const reload = useCallback(() => setReads((n) => n + 1), []);
  const result = answer?.result ?? null;
  const loading = answer?.key !== queryKey;
  const error = loading ? "" : answer?.error ?? "";
  const [words, setWords] = useState(query.q ?? "");
  const [shownQ, setShownQ] = useState(query.q ?? "");
  if (shownQ !== (query.q ?? "")) {
    // The address changed (back, a chip removed): the box follows it.
    setShownQ(query.q ?? "");
    setWords(query.q ?? "");
  }

  useEffect(() => {
    let alive = true;
    searchMarket(query)
      .then((next) => alive && setAnswer({ key: queryKey, result: next, error: "" }))
      .catch((err) => alive && setAnswer((cur) => ({ key: queryKey, result: cur?.result ?? null, error: catalogError(err, t) })));
    return () => {
      alive = false;
    };
  }, [query, queryKey, reads, t]);

  const go = (next: MarketQuery) => {
    const qs = marketQueryString(next);
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  // Prototype market.html: the list narrows while one types. Wait for a pause,
  // and for an input method to finish composing, before changing the address.
  const composing = useRef(false);
  const [composed, setComposed] = useState(0);
  const latest = useRef({ query, go });
  useEffect(() => {
    latest.current = { query, go };
  });
  useEffect(() => {
    if (composing.current || words.trim() === (latest.current.query.q ?? "").trim()) return;
    const timer = window.setTimeout(() => {
      const { query: current, go: apply } = latest.current;
      apply({ ...current, q: words, page: 1 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [words, composed]);

  const authorNames = useMemo(
    () => Object.fromEntries((result?.facets.authors ?? []).map((a) => [a.id, a.role === "admin" || !a.name ? t("Platform") : a.name])),
    [result, t],
  );
  // Spec 2026-11-06 §3: the featured rows show on the plain market only (no search, filter, favorites or later page).
  const plain = !hasConditions(query) && !query.favorites && (query.page ?? 1) === 1;
  const featured = useFeatured();
  const pageSize = result?.page_size || 24;
  const pages = result ? Math.max(1, Math.ceil(result.total / pageSize)) : 1;
  const page = query.page ?? 1;

  const items = result?.items ?? [];
  const kinds = query.kind ?? [];
  const facetCount = FACET_KEYS.filter((key) => key !== "kind").reduce((sum, key) => sum + (query[key] ?? []).length, 0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // The chosen row; until one is chosen the first row's detail stands beside the list.
  const [chosen, setChosen] = useState(() => returnedRow() ?? "");
  const [sheet, setSheet] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const closeSheet = useCallback(() => setSheet(false), []);
  const current = items.find((entry) => itemKey(entry) === chosen) ?? items[0] ?? null;
  const viewerId = auth.loading ? undefined : auth.userId;

  const joinAll = async (entries: CatalogEntry[], clear: () => void) => {
    try {
      const { complete } = await runBatch({
        title: t("Joining {{count}} items", { count: entries.length }),
        items: entries.map((entry) => ({ key: itemKey(entry), label: entry.title })),
        work: (key) => joinItem(...splitKey(key)),
        said: (count) => t("Joined {{count}}; they are in My learning", { count }),
        action: () => ({ label: t("Go study"), run: () => router.push("/tasks") }),
      });
      if (complete) clear();
      reload();
    } catch (reason) {
      notify(catalogError(reason, t), { tone: "error" });
    }
  };
  const keepAll = async (entries: CatalogEntry[], favorited: boolean, clear: () => void) => {
    try {
      const { complete } = await runBatch({
        title: favorited ? t("Adding {{count}} to favorites", { count: entries.length }) : t("Removing {{count}} from favorites", { count: entries.length }),
        items: entries.map((entry) => ({ key: itemKey(entry), label: entry.title })),
        work: (key) => setFavorite(...splitKey(key), favorited),
        said: (count) => (favorited ? t("{{count}} added to favorites", { count }) : t("{{count}} removed from favorites", { count })),
      });
      if (complete) clear();
      reload();
    } catch (reason) {
      notify(catalogError(reason, t), { tone: "error" });
    }
  };
  const onFavoriteChanged = useCallback((entry: CatalogEntry, favorited: boolean) => {
    // On "My favorites", an item taken out leaves the list at once.
    setAnswer((cur) => {
      if (!cur?.result) return cur;
      const gone = Boolean(query.favorites) && !favorited;
      const same = (item: CatalogEntry) => itemKey(item) === itemKey(entry);
      return {
        ...cur,
        result: {
          ...cur.result,
          total: gone ? Math.max(0, cur.result.total - 1) : cur.result.total,
          items: gone ? cur.result.items.filter((item) => !same(item)) : cur.result.items.map((item) => (same(item) ? { ...item, favorited } : item)),
        },
      };
    });
  }, [query.favorites]);
  const columns = useMemo(() => marketColumns({ t, nameOf, classificationOf, onFavoriteChanged }), [classificationOf, nameOf, onFavoriteChanged, t]);

  return (
    <ListDetail
      open={sheet}
      onClose={closeSheet}
      closeLabel={t("Close")}
      detailLabel={t("Details")}
      detail={current ? <MarketDetail key={itemKey(current)} entry={current} nameOf={nameOf} classificationOf={classificationOf} onChanged={() => { setFlash(itemKey(current)); reload(); }} /> : null}
    >
    <PageContainer data-testid="market-browser">
      <PageHeader
        title={t("Learning market")}
        meta={result ? (
          <span className="text-[13px] text-[var(--muted-foreground)]" role="status">{t("{{count}} results", { count: result.total })}</span>
        ) : undefined}
        action={<Link href="/mine?create=1" className={pageActionClass("secondary")}>{t("Make one yourself")}</Link>}
      />
      <UnderTabs
        label={t("Learning market")}
        className="-mt-1 mb-4"
        items={[
          { key: "all", label: t("All"), active: !query.favorites && !kinds.length, onSelect: () => go({ ...query, kind: [], favorites: false, page: 1 }) },
          ...CATALOG_KINDS.map((kind) => ({
            key: kind as string,
            label: kindLabel(kind, t),
            count: result?.facets.kinds?.[kind] ?? null,
            active: !query.favorites && kinds.length === 1 && kinds[0] === kind,
            onSelect: () => go({ ...query, kind: [kind], favorites: false, page: 1 }),
          })),
          // Follow-ups §1: "My favorites" is a tab of the market (``favorites=1`` in the address).
          { key: "favorites", label: t("My favorites"), active: Boolean(query.favorites), onSelect: () => go({ ...query, favorites: true, page: 1 }) },
        ]}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t("Sort")} className={SEGMENT_TRACK_CLASS}>
          {([
            ["newest", t("Newest")],
            ["popular", t("Most learners")],
            ["rating", t("Highest rated")],
            ["fit", t("For you")],
          ] as const).map(([sort, label]) => {
            const on = (query.sort ?? "newest") === sort;
            return (
              <button key={sort} type="button" aria-pressed={on} className={segmentTabClass(on)}
                onClick={() => go({ ...query, sort: sort as SortOrder, page: 1 })}>
                {label}
              </button>
            );
          })}
        </div>
        <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}
          className={`${actionClass} aria-expanded:border-[var(--border-hover)] aria-expanded:bg-[var(--muted)]`}>
          <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden />
          {t("Filters")}
          {facetCount ? <span className="min-w-5 rounded-full bg-[var(--primary)] px-1.5 text-center text-[12px] font-semibold leading-5 text-[var(--primary-foreground)]">{facetCount}</span> : null}
        </button>
        <form
          role="search"
          className="relative ml-auto w-full sm:w-[300px]"
          onSubmit={(e) => {
            e.preventDefault();
            go({ ...query, q: words, page: 1 });
          }}
        >
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          {/* Typing searches after a pause; Enter searches at once. */}
          <input type="search" className="h-9 w-full rounded-sm border border-border bg-card pl-9 pr-3 text-[14px] text-foreground shadow-[var(--shadow-control)] outline-none placeholder:text-[var(--muted-foreground)]" value={words} maxLength={100}
            aria-label={t("Search the market")} placeholder={t("Search titles, introductions, authors and tags")}
            onChange={(e) => setWords(e.target.value)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; setComposed((n) => n + 1); }} />
        </form>
      </div>
      {filtersOpen ? (
        <div className="dt-popover-in mb-3">
          <FacetSidebar query={query} facets={result?.facets ?? null} taxonomy={taxonomy} index={index} onChange={go} />
        </div>
      ) : null}
      <div className="space-y-3">
        <ActiveFilters query={query} nameOf={nameOf} subjectNameOf={subjectNameOf} authorNames={authorNames} onChange={go} />
        {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
        {!result && loading ? (
          <LearningSkeleton count={6} />
        ) : result && items.length === 0 ? (
          !query.favorites && !hasConditions(query) ? (
            // Polish batch §4: an empty market invites the first content.
            <div data-testid="market-empty">
              <LearningEmptyState
                icon={<Compass size={20} strokeWidth={1.8} aria-hidden />}
                title={t("Nothing here yet. Create the first course or practice set.")}
                action={
                  <>
                    <Link href="/mine?create=1" className={primaryClass}>{t("Create a course")}</Link>
                    <Link href="/practice-sets?tab=mine" className={actionClass}>{t("Create a practice set")}</Link>
                  </>
                }
              />
            </div>
          ) : (
            <LearningEmptyState
              title={query.favorites && !hasConditions(query)
                ? t("No favorites yet. Use the heart on anything in the market to keep it here.")
                : t("Nothing matches these conditions.")}
              action={hasConditions(query) ? (
                <button type="button" className={actionClass} onClick={() => go(clearConditions(query))}>
                  {t("Clear filters")}
                </button>
              ) : undefined}
            />
          )
        ) : result ? (
          <DataTable
            label={t("Learning market")}
            storageKey="market"
            rowTestId="market-row"
            className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}
            loading={loading}
            rows={items}
            rowKey={itemKey}
            columns={columns}
            selectedKey={current ? itemKey(current) : null}
            onSelect={(entry) => {
              setChosen(itemKey(entry));
              rememberRow(itemKey(entry));
              setSheet(true);
            }}
            onOpen={(entry) => router.push(itemHref(entry.kind, entry.id))}
            flashKey={flash}
            note={t("An administrator looks at everything before it goes into the market.")}
            paging={{ page, pages, total: result.total, onPage: (next) => go({ ...query, page: next }) }}
            bulk={{
              actions: (picked, clear) => {
                const open = picked.filter((entry) => !entry.joined && (viewerId === undefined || entry.owner_id !== viewerId));
                const kept = picked.every((entry) => entry.favorited);
                return (
                  <>
                    <Button size="sm" disabled={!open.length} onClick={() => void joinAll(open, clear)}><Plus size={14} aria-hidden />{t("Join {{count}}", { count: open.length })}</Button>
                    <Button size="sm" variant="secondary" onClick={() => void keepAll(picked, !kept, clear)}><Heart size={14} aria-hidden />{kept ? t("Remove from favorites") : t("Add to favorites")}</Button>
                  </>
                );
              },
            }}
          />
        ) : null}
        {plain && <FeaturedRows featured={featured} nameOf={nameOf} classificationOf={classificationOf} />}
      </div>
    </PageContainer>
    </ListDetail>
  );
}

const itemKey = (entry: { kind: string; id: string }) => `${entry.kind}:${entry.id}`;
const splitKey = (key: string): [string, string] => [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
