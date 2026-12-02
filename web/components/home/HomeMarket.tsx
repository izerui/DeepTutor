"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { authorLabel, catalogError, itemHref, kindLabel, studyHref } from "@/components/catalog/catalog-format";
import { formatRating } from "@/components/catalog/Reviews";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { getCatalogItem, joinItem, type CatalogEntry } from "@/lib/catalog-api";

/** What the home receives for each new listing (the full market entry; older servers send fewer fields). */
export type HomeMarketEntry = Pick<CatalogEntry, "kind" | "id" | "title" | "author" | "author_role"> &
  Partial<Pick<CatalogEntry, "summary" | "learners" | "rating" | "rating_count" | "joined">>;

const primaryButton =
  "inline-flex h-8 items-center rounded-full bg-[var(--primary)] px-3.5 text-[12.5px] font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:opacity-50";
const ghostButton =
  "inline-flex h-8 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 text-[12.5px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]";
const tag = "rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11.5px] text-[var(--muted-foreground)]";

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
    <div className="flex min-w-0 flex-col gap-2.5 rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-5 transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(60,50,30,0.08)]" data-testid="home-market-card">
      <div className="flex items-start justify-between gap-2">
        <TutorFace kind={faceForKey(`${entry.kind}:${entry.id}`)} size={44} />
        <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[11.5px] text-[var(--muted-foreground)]">{kindLabel(entry.kind, t)}</span>
      </div>
      <Link href={itemHref(entry.kind, entry.id)} className="line-clamp-2 font-serif text-[18px] font-bold leading-snug text-[var(--foreground)] hover:underline">
        {entry.title}
      </Link>
      <span className="truncate text-[12px] text-[var(--muted-foreground)]">{authorLabel(entry, t)}</span>
      <p className="line-clamp-2 min-h-[46px] text-[14px] leading-relaxed text-[var(--foreground)]/80">{entry.summary || ""}</p>
      <div className="flex flex-wrap gap-1.5">
        {(entry.learners ?? 0) > 0 && <span className={tag}>{t("{{count}} learners", { count: entry.learners })}</span>}
        {rated && <span className={tag}>★ {formatRating(entry.rating ?? 0)} ({entry.rating_count})</span>}
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        {joined ? (
          <button type="button" className={primaryButton} disabled={busy} onClick={study}>{t("Start learning")}</button>
        ) : (
          <button type="button" className={primaryButton} disabled={busy} onClick={join}>{t("Join")}</button>
        )}
        <Link href={itemHref(entry.kind, entry.id)} className={ghostButton}>{t("Details")}</Link>
      </div>
      {error && <p role="alert" className="text-[12px] text-red-600">{error}</p>}
    </div>
  );
}

/** The prototype's "New in the learning market": a heading, a kind filter, a search that goes to the
 *  market, and the newest listings as cards. Shown even when nothing is new, with a way into the market. */
export function HomeMarket({ items, onJoined }: { items: HomeMarketEntry[]; onJoined: () => void }) {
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
    <section aria-labelledby="home-market" className="space-y-5" data-testid="home-market">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="home-market" className="font-serif text-[30px] font-bold leading-tight text-[var(--foreground)] sm:text-[36px]">
            {t("New in the learning market")}
          </h2>
          <p className="mt-1.5 text-[14px] text-[var(--muted-foreground)]">
            {t("Courses, practice sets, books and paths that authors published. Once you join, they show up in your subjects and practice.")}
          </p>
        </div>
        <Link href="/market" className={ghostButton}>{t("Go to the learning market")}</Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {kinds.length > 0 && (
          <div role="tablist" aria-label={t("Filter by kind")} className={SEGMENT_TRACK_CLASS}>
            {["", ...kinds].map((k) => (
              <button key={k || "all"} type="button" role="tab" aria-selected={kind === k} className={segmentTabClass(kind === k)} onClick={() => setKind(k)}>
                {k ? kindLabel(k, t) : t("All")}
              </button>
            ))}
          </div>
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
            className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--card)] pl-9 pr-3 text-[13.5px] outline-none focus:border-[var(--ring)]" />
        </form>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[var(--border)] px-6 py-10 text-center" data-testid="home-market-empty">
          <p className="text-[14px] text-[var(--muted-foreground)]">{t("Nothing new in the learning market yet.")}</p>
          <Link href="/market" className={`${ghostButton} mt-3`}>{t("Go to the learning market")}</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-[var(--border)] px-6 py-8 text-center text-[14px] text-[var(--muted-foreground)]">
          {t("Nothing of this kind yet.")}
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
          {shown.map((entry) => (
            <MarketTile key={`${entry.kind}:${entry.id}`} entry={entry} onJoined={onJoined} />
          ))}
        </div>
      )}
    </section>
  );
}
