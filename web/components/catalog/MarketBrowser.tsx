"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { actionClass, primaryClass } from "@/components/common/form-styles";
import { PageHeader, SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { marketQueryString, searchMarket, type MarketPage, type MarketQuery, type SortOrder } from "@/lib/catalog-api";

import { catalogError } from "./catalog-format";
import { ActiveFilters, FacetSidebar } from "./FacetSidebar";
import { FeaturedRows, useFeatured } from "./FeaturedRows";
import { ItemCard } from "./ItemCard";
import { clearConditions, hasConditions, parseMarketQuery } from "./market-query";
import { subjectLabel, useTaxonomy } from "./useTaxonomy";

/** The learning market (platform batch 1 §5.1); every condition lives in the address. */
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
  }, [query, queryKey, t]);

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

  return (
    <div data-testid="market-browser">
      {/* Prototype market.html: the search sits beside the title; tabs and sort share one bar. */}
      <PageHeader
        title={t("Learning market")}
        description={t("Find books, knowledge bases, Mastery Paths, practice sets and courses, and join to learn.")}
        action={
          <form
            role="search"
            className="relative w-full sm:w-[360px]"
            onSubmit={(e) => {
              e.preventDefault();
              go({ ...query, q: words, page: 1 });
            }}
          >
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
            {/* Typing searches after a pause; Enter searches at once. The prototype has no separate button. */}
            <input type="search" className="h-11 w-full rounded-full border border-border bg-card pl-10 pr-4 text-[14px] text-foreground shadow-[var(--shadow-control)] outline-none placeholder:text-[var(--muted-foreground)]" value={words} maxLength={100}
              aria-label={t("Search the market")} placeholder={t("Search titles, introductions, authors and tags")}
              onChange={(e) => setWords(e.target.value)}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={() => { composing.current = false; setComposed((n) => n + 1); }} />
          </form>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {/* Follow-ups §1: "My favorites" is a tab of the market (``favorites=1`` in the address). */}
        <div role="tablist" aria-label={t("Learning market")} className={SEGMENT_TRACK_CLASS}>
          {([
            [false, t("All")],
            [true, t("My favorites")],
          ] as const).map(([favorites, label]) => {
            const on = Boolean(query.favorites) === favorites;
            return (
              <button key={String(favorites)} type="button" role="tab" aria-selected={on}
                className={segmentTabClass(on)}
                onClick={() => go({ ...query, favorites, page: 1 })}>
                {label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span id="market-sort" className="text-[12px] text-[var(--muted-foreground)]">{t("Sort")}</span>
          <div role="group" aria-labelledby="market-sort" className={SEGMENT_TRACK_CLASS}>
            {([
              ["newest", t("Newest")],
              ["popular", t("Most learners")],
              ["rating", t("Highest rated")],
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
        </div>
      </div>

      <div className="flex flex-col gap-7 md:flex-row md:items-start">
        <div className="md:w-[236px] md:shrink-0">
          <FacetSidebar query={query} facets={result?.facets ?? null} taxonomy={taxonomy} index={index} onChange={go} />
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <ActiveFilters query={query} nameOf={nameOf} subjectNameOf={subjectNameOf} authorNames={authorNames} onChange={go} />
          {plain && <FeaturedRows featured={featured} nameOf={nameOf} classificationOf={classificationOf} />}
          {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
          {result && (
            <p className="text-[12px] text-[var(--muted-foreground)]" role="status">
              {t("{{count}} results", { count: result.total })}
            </p>
          )}
          {!result && loading ? (
            <div aria-busy="true" className="dt-loading-grid">
              {Array.from({length: 8}, (_, index) => (
                <div key={index} aria-hidden className="min-h-[210px] rounded-lg border border-[var(--border-soft)]" />
              ))}
            </div>
          ) : result && result.items.length === 0 ? (
            !query.favorites && !hasConditions(query) ? (
              // Polish batch §4: an empty market invites the first content.
              <div className="space-y-3 rounded-lg border border-dashed border-[var(--border)] p-8 text-center" data-testid="market-empty">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  {t("Nothing here yet. Create the first course or practice set.")}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/tasks?tab=courses" className={primaryClass}>{t("Create a course")}</Link>
                  <Link href="/practice-sets?tab=mine" className={actionClass}>{t("Create a practice set")}</Link>
                </div>
              </div>
            ) : (
            <div className="space-y-2 rounded-lg border border-dashed border-[var(--border)] p-8 text-center">
              <p className="text-[13px] text-[var(--muted-foreground)]">
                {query.favorites && !hasConditions(query)
                  ? t("No favorites yet. Use the heart on anything in the market to keep it here.")
                  : t("Nothing matches these conditions.")}
              </p>
              {hasConditions(query) && (
                <button type="button" className={actionClass} onClick={() => go(clearConditions(query))}>
                  {t("Clear filters")}
                </button>
              )}
            </div>
            )
          ) : (
            <div className="dt-page-container">
            <div className="dt-loading-grid" aria-busy={loading} inert={loading}>
              {(result?.items ?? []).map((entry) => (
                <ItemCard key={`${entry.kind}:${entry.id}`} entry={entry} nameOf={nameOf} classificationOf={classificationOf}
                  viewerId={auth.loading ? undefined : auth.userId}
                  onFavoriteChanged={(favorited) => {
                    // On "My favorites", an item taken out leaves the list at once.
                    if (query.favorites && !favorited) {
                      setAnswer((cur) => cur?.result ? {
                        ...cur,
                        result: {
                          ...cur.result,
                          total: Math.max(0, cur.result.total - 1),
                          items: cur.result.items.filter((item) => item.kind !== entry.kind || item.id !== entry.id),
                        },
                      } : cur);
                    }
                  }} />
              ))}
            </div>
            </div>
          )}
          {result && pages > 1 && (
            <nav aria-label={t("Pages")} className="flex items-center justify-center gap-3 pt-2 text-[12.5px]">
              <button type="button" className={actionClass} disabled={page <= 1} onClick={() => go({ ...query, page: page - 1 })}>
                {t("Previous")}
              </button>
              <span>{t("Page {{page}} of {{pages}}", { page, pages })}</span>
              <button type="button" className={actionClass} disabled={page >= pages} onClick={() => go({ ...query, page: page + 1 })}>
                {t("Next")}
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
