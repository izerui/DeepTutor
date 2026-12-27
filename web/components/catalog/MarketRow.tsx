"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { joinItem, type CatalogEntry } from "@/lib/catalog-api";

import { authorHref, authorLabel, catalogError, itemHref, kindLabel, studyHref } from "./catalog-format";
import { FavoriteButton } from "./FavoriteButton";
import { joinLabel } from "./ItemCard";
import { formatRating } from "./Reviews";

const small =
  "relative z-[1] inline-flex h-[30px] shrink-0 items-center whitespace-nowrap rounded-tag border border-[var(--border)] bg-[var(--card)] px-2.5 text-[13px] font-medium shadow-[var(--shadow-control)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed";
const tag = "dt-tag inline-flex h-[22px] shrink-0 items-center px-2 text-[12px] font-medium";

/** One item of the market list. The row shows it in the detail beside the list; its title opens the full page. */
export function MarketRow({
  entry,
  nameOf,
  classificationOf,
  viewerId,
  selected,
  onSelect,
  onFavoriteChanged,
}: {
  entry: CatalogEntry;
  nameOf: (id: string) => string;
  classificationOf?: (entry: CatalogEntry) => string;
  /** The viewer's account id; undefined while unknown, when no action is offered. */
  viewerId?: string | null;
  selected: boolean;
  onSelect: () => void;
  onFavoriteChanged?: (favorited: boolean) => void;
}) {
  const { t } = useTranslation();
  const [joined, setJoined] = useState(entry.joined ?? null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const mine = viewerId !== undefined && Boolean(entry.owner_id) && entry.owner_id === viewerId;
  // Paths and knowledge bases need more than the row knows to open; their introduction does.
  const continueHref = ["course", "practice_set", "book"].includes(entry.kind)
    ? studyHref({ kind: entry.kind, id: entry.id })
    : itemHref(entry.kind, entry.id);
  const join = async () => {
    setJoining(true);
    setError("");
    try {
      await joinItem(entry.kind, entry.id);
      setJoined("self");
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setJoining(false);
    }
  };
  const classification = classificationOf
    ? classificationOf(entry)
    : [...entry.stages, ...(entry.grades ?? []), ...entry.subjects].map(nameOf).join(" · ");
  const rated = entry.rating != null && (entry.rating_count ?? 0) > 0;
  return (
    <li
      data-testid="market-card"
      data-selected={selected || undefined}
      className={`relative flex items-center gap-3 px-5 py-3 transition-colors max-sm:px-4 ${selected ? "bg-[var(--accent)] shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-[var(--surface-hover)]"}`}
    >
      <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={t("Show {{name}}", { name: entry.title })} className="absolute inset-0 !scale-100" />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-x-2 gap-y-1 max-sm:flex-wrap">
          <Link href={itemHref(entry.kind, entry.id)} className="relative z-[1] text-[14px] font-medium max-sm:line-clamp-2 sm:truncate hover:text-[var(--primary)]">
            {entry.title}
          </Link>
          <span className={`${tag} bg-[var(--muted)]`}>{kindLabel(entry.kind, t)}</span>
          {entry.updated && (
            // Spec 2026-11-11 §7: a favorite whose content changed since one last looked.
            <span className={`${tag} bg-[var(--accent)] text-[var(--primary-hover)]`} data-testid="card-updated">{t("Has updates")}</span>
          )}
          {joined && <span className={`${tag} bg-success-surface text-success-foreground`}>{t("You joined")}</span>}
        </p>
        {entry.summary ? <p className="mt-0.5 truncate text-[13px] text-[var(--ink-secondary)]">{entry.summary}</p> : null}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] text-[var(--muted-foreground)]">
          {entry.owner_id ? (
            <Link href={authorHref(entry.owner_id)} className="relative z-[1] hover:text-[var(--primary)] hover:underline">{authorLabel(entry, t)}</Link>
          ) : (
            <span>{authorLabel(entry, t)}</span>
          )}
          {classification && <span className="truncate">{classification}</span>}
          {entry.difficulty && <span>{nameOf(entry.difficulty)}</span>}
          {/* Nobody yet reads as new, not as a zero. */}
          <span>{entry.learners ? t("{{count}} learners", { count: entry.learners }) : t("Just listed")}</span>
          {rated && (
            <span className="inline-flex items-center gap-1" data-testid="card-rating"
              aria-label={t("Rated {{rating}} out of 5 by {{count}}", { rating: formatRating(entry.rating ?? 0), count: entry.rating_count })}>
              <Star size={12} aria-hidden className="text-[var(--chart-honey)]" fill="currentColor" />
              <span aria-hidden>{formatRating(entry.rating ?? 0)} ({entry.rating_count})</span>
            </span>
          )}
        </p>
        {error && <p role="alert" className="mt-1 text-[12px] text-destructive">{error}</p>}
      </div>
      <span className="relative z-[1]">
        <FavoriteButton compact kind={entry.kind} itemId={entry.id} favorited={Boolean(entry.favorited)} onChanged={onFavoriteChanged} />
      </span>
      {viewerId === undefined ? null : joined ? (
        <Link href={continueHref} className={small}>{t("Continue studying")}</Link>
      ) : !mine && (
        <button type="button" disabled={joining} onClick={() => void join()} className={small}>{joinLabel(entry.kind, t)}</button>
      )}
    </li>
  );
}
