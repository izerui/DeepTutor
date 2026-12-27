import { Star } from "lucide-react";
import Link from "next/link";

import type { CatalogEntry } from "@/lib/catalog-api";
import { NameCell, type Column } from "@/shared/ui/DataTable";

import { authorHref, authorLabel, kindLabel } from "./catalog-format";
import { FavoriteButton } from "./FavoriteButton";
import { formatRating } from "./Reviews";

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tag = "inline-flex h-[22px] items-center whitespace-nowrap rounded-tag px-2 text-[12px] font-medium";

/** The market's columns: what it is, who made it, what for, how many are in it. The detail beside the list joins it. */
export function marketColumns({ t, nameOf, classificationOf, onFavoriteChanged }: {
  t: Translate;
  nameOf: (id: string) => string;
  classificationOf?: (entry: CatalogEntry) => string;
  onFavoriteChanged: (entry: CatalogEntry, favorited: boolean) => void;
}): Column<CatalogEntry>[] {
  const classified = (entry: CatalogEntry) => classificationOf
    ? classificationOf(entry)
    : [...entry.stages, ...(entry.grades ?? []), ...entry.subjects].map(nameOf).join(" · ");
  return [
    {
      key: "name", header: t("Name"), sort: (entry) => entry.title,
      cell: (entry) => (
        <NameCell
          title={
            <>
              {entry.title}
              {/* Spec 2026-11-11 §7: a favorite whose content changed since one last looked. */}
              {entry.updated ? <span className={`${tag} ml-2 bg-[var(--accent)] text-[var(--primary-hover)]`} data-testid="card-updated">{t("Has updates")}</span> : null}
            </>
          }
          detail={
            <>
              {entry.owner_id ? <Link href={authorHref(entry.owner_id)} className="hover:text-[var(--primary)] hover:underline">{authorLabel(entry, t)}</Link> : authorLabel(entry, t)}
              {entry.summary ? ` · ${entry.summary}` : ""}
            </>
          }
        />
      ),
    },
    { key: "classification", header: t("Classification"), hideBelow: "xl", phone: "second", cell: (entry) => <span className="line-clamp-1 text-[13px]">{classified(entry) || "—"}</span> },
    { key: "kind", header: t("Kind"), hideBelow: "lg", sort: (entry) => kindLabel(entry.kind, t), cell: (entry) => <span className={`${tag} bg-[var(--muted)]`}>{kindLabel(entry.kind, t)}</span> },
    {
      key: "rating", header: t("Rating"), hideBelow: "xl", sort: (entry) => entry.rating ?? null,
      cell: (entry) => entry.rating != null && (entry.rating_count ?? 0) > 0 ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap text-[13px]" data-testid="card-rating"
          aria-label={t("Rated {{rating}} out of 5 by {{count}}", { rating: formatRating(entry.rating), count: entry.rating_count })}>
          <Star size={12} aria-hidden className="text-[var(--chart-honey)]" fill="currentColor" />
          <span aria-hidden>{formatRating(entry.rating)} ({entry.rating_count})</span>
        </span>
      ) : <span className="text-[var(--muted-foreground)]">—</span>,
    },
    // Nobody yet reads as new, not as a zero.
    { key: "learners", header: t("Learning it"), align: "right", hideBelow: "lg", sort: (entry) => entry.learners ?? 0, cell: (entry) => entry.learners || <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{t("Just listed")}</span> },
    {
      key: "state", header: <span className="sr-only">{t("Status")}</span>, align: "right", phone: "end", className: "whitespace-nowrap",
      cell: (entry) => (
        <span className="inline-flex items-center gap-2">
          {entry.joined ? <span className={`${tag} bg-success-surface text-success-foreground`}>{t("You joined")}</span> : null}
          <FavoriteButton key={String(entry.favorited)} compact kind={entry.kind} itemId={entry.id} favorited={Boolean(entry.favorited)} onChanged={(favorited) => onFavoriteChanged(entry, favorited)} />
        </span>
      ),
    },
  ];
}
