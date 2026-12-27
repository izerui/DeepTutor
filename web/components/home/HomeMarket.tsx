"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { authorLabel, catalogError, itemHref, kindLabel, studyHref } from "@/components/catalog/catalog-format";
import { formatRating } from "@/components/catalog/Reviews";
import { Panel } from "@/shared/ui/Panel";
import { actionClass as ghostButton } from "@/components/common/form-styles";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { getCatalogItem, joinItem, type CatalogEntry } from "@/lib/catalog-api";

/** What the home receives for each new listing (the full market entry; older servers send fewer fields). */
export type HomeMarketEntry = Pick<CatalogEntry, "kind" | "id" | "title" | "author" | "author_role"> &
  Partial<Pick<CatalogEntry, "summary" | "learners" | "rating" | "rating_count" | "joined">>;

const smallButton =
  "dt-action inline-flex h-[30px] shrink-0 items-center rounded-tag border border-[var(--border)] bg-[var(--card)] px-2.5 text-[13px] font-medium hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed";

function MarketTile({ entry, onJoined }: { entry: HomeMarketEntry; onJoined: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [joined, setJoined] = useState(Boolean(entry.joined));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rated = entry.rating != null && (entry.rating_count ?? 0) > 0;

  const join = () => {
    setBusy(true);
    setError("");
    joinItem(entry.kind, entry.id)
      .then(() => {
        setJoined(true);
        onJoined();
      })
      .catch((err) => setError(catalogError(err, t)))
      .finally(() => setBusy(false));
  };
  // Where "start learning" leads depends on the item (a path, a knowledge base…); the intro knows.
  const study = () => {
    setBusy(true);
    setError("");
    getCatalogItem(entry.kind, entry.id)
      .then((detail) => router.push(studyHref(detail.study)))
      .catch((err) => {
        setError(catalogError(err, t));
        setBusy(false);
      });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 transition-colors hover:bg-[var(--surface-hover)]" data-testid="home-market-card">
      <div className="min-w-[220px] flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <Link href={itemHref(entry.kind, entry.id)} className="truncate text-[14px] font-medium hover:text-[var(--primary)]">
            {entry.title}
          </Link>
          <span className="dt-tag inline-flex h-[22px] shrink-0 items-center bg-[var(--muted)] px-2 text-[12px] font-medium">{kindLabel(entry.kind, t)}</span>
        </p>
        {entry.summary ? <p className="mt-0.5 truncate text-[13px] text-[var(--ink-secondary)]">{entry.summary}</p> : null}
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-[var(--muted-foreground)]">
          <span>{authorLabel(entry, t)}</span>
          {(entry.learners ?? 0) > 0 && <span>{t("{{count}} learners", { count: entry.learners })}</span>}
          {rated && <span>★ {formatRating(entry.rating ?? 0)} ({entry.rating_count})</span>}
        </p>
        {error && <p role="alert" className="mt-1 text-[12px] text-destructive">{error}</p>}
      </div>
      <button type="button" className={smallButton} disabled={busy} onClick={joined ? study : join}>
        {t(joined ? "Start learning" : "Join")}
      </button>
    </li>
  );
}

/** What is new in the learning market: a kind filter, a search that goes to the market, and the
 *  newest listings as rows. Shown even when nothing is new, with a way into the market. */
export function HomeMarket({ items, loading = false, onJoined }: { items: HomeMarketEntry[]; loading?: boolean; onJoined: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  // Only the kinds that actually have something new, in the market's usual order.
  const kinds = useMemo(() => {
    const order: string[] = ["course", "practice_set", "book", "mastery_path", "knowledge_base"];
    const present = new Set<string>(items.map((item) => item.kind));
    return [...order.filter((k) => present.has(k)), ...[...present].filter((k) => !order.includes(k))];
  }, [items]);
  const shown = kind ? items.filter((item) => item.kind === kind) : items;

  return (
    <Panel flush headingId="home-market" data-testid="home-market" title={t("New in the learning market")}
      action={<Link href="/market" prefetch={false} className="dt-link">{t("Learning market")}</Link>}>
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        {kinds.length > 0 && (
          <SegmentedTabs
            ariaLabel={t("Filter by kind")}
            items={["", ...kinds].map((k) => ({
              key: k,
              label: k ? kindLabel(k, t) : t("All"),
            }))}
            value={kind}
            onChange={setKind}
          />
        )}
        <form role="search" className="relative ml-auto w-full sm:w-[280px]"
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim();
            router.push(q ? `/market?q=${encodeURIComponent(q)}` : "/market");
          }}>
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("Search courses, books and practice sets")}
            placeholder={t("Search courses, books and practice sets")}
            className="h-9 w-full rounded-sm border border-border bg-card pl-9 pr-3 text-[14px] shadow-[var(--shadow-control)] outline-none" />
        </form>
      </div>

      {loading ? (
        <div aria-busy="true" className="space-y-4 px-5 pb-5">
          {[60, 44, 52].map((width) => <span key={width} className="dt-sk block h-3" style={{ width: `${width}%` }} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="border-t border-[var(--border-soft)] px-6 py-10 text-center" data-testid="home-market-empty">
          <p className="text-[14px] text-[var(--muted-foreground)]">{t("Nothing new in the learning market yet.")}</p>
          <Link href="/market" className={`${ghostButton} mt-3`}>{t("Go to the learning market")}</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="border-t border-[var(--border-soft)] px-6 py-8 text-center text-[14px] text-[var(--muted-foreground)]">
          {t("Nothing of this kind yet.")}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
          {shown.map((entry) => (
            <MarketTile key={`${entry.kind}:${entry.id}`} entry={entry} onJoined={onJoined} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
