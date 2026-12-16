"use client";

import { BookOpen, ClipboardList, Database, GraduationCap, Layers, Star, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { joinItem, type CatalogEntry } from "@/lib/catalog-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";

import { authorHref, authorLabel, catalogError, itemHref, kindLabel, studyHref } from "./catalog-format";
import { FavoriteButton } from "./FavoriteButton";
import { formatRating } from "./Reviews";

export const KIND_ICON: Record<string, LucideIcon> = {
  book: BookOpen,
  knowledge_base: Database,
  mastery_path: GraduationCap,
  practice_set: ClipboardList,
  course: Layers,
};

/**
 * One item in the market (§5.1): kind, title, author, classification, difficulty,
 * learners, joined; its rating and a favorite toggle (follow-ups §1).
 */
export function ItemCard({
  entry,
  nameOf,
  classificationOf,
  onFavoriteChanged,
  viewerId,
}: {
  entry: CatalogEntry;
  nameOf: (id: string) => string;
  /** The classification line; stages, grades and subjects by name otherwise. */
  classificationOf?: (entry: CatalogEntry) => string;
  onFavoriteChanged?: (favorited: boolean) => void;
  /** The viewer's account id; when given, the card ends with join / continue (prototype market.html). */
  viewerId?: string | null;
}) {
  const { t, i18n } = useTranslation();
  const [joined, setJoined] = useState(entry.joined ?? null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");
  const mine = viewerId !== undefined && Boolean(entry.owner_id) && entry.owner_id === viewerId;
  // Paths and knowledge bases need more than the card knows to open; their introduction does.
  const continueHref = ["course", "practice_set", "book"].includes(entry.kind)
    ? studyHref({ kind: entry.kind, id: entry.id })
    : itemHref(entry.kind, entry.id);
  const join = async () => {
    setJoining(true);
    setJoinError("");
    try {
      await joinItem(entry.kind, entry.id);
      setJoined("self");
    } catch (err) {
      setJoinError(catalogError(err, t));
    } finally {
      setJoining(false);
    }
  };
  const Icon = KIND_ICON[entry.kind] ?? BookOpen;
  const classification = classificationOf
    ? classificationOf(entry)
    : [...entry.stages, ...(entry.grades ?? []), ...entry.subjects].map(nameOf).join(" · ");
  const rated = entry.rating != null && (entry.rating_count ?? 0) > 0;
  // The title link covers the card; the author's name links to their page above it (spec 2026-11-06 §2).
  return (
    <div className="dt-lift relative flex min-w-0 flex-col gap-2.5 rounded-lg border border-[var(--border-soft)] bg-card p-5" data-testid="market-card">
      <span className="flex items-center gap-1.5 pr-7 text-[12px] text-[var(--muted-foreground)]">
        <TutorFace kind={faceForKey(`${entry.kind}:${entry.id}`)} size={40} />
        <Icon size={13} aria-hidden className="shrink-0" />
        {kindLabel(entry.kind, t)}
        {entry.updated && (
          // Spec 2026-11-11 §7: a favorite whose content changed since one last looked.
          <span className="ml-auto rounded-full bg-[var(--fresh-tag)] px-2 py-0.5 font-medium text-[var(--fresh-text)]" data-testid="card-updated">
            {t("Has updates")}
          </span>
        )}
        {joined && (
          <span className={`${entry.updated ? "" : "ml-auto "}shrink-0 whitespace-nowrap rounded-full bg-success-surface px-2 py-0.5 font-medium text-success-foreground`}>
            {t("You joined")}
          </span>
        )}
      </span>
      <Link href={itemHref(entry.kind, entry.id)}
        className="line-clamp-2 font-serif text-[18px] font-bold leading-snug text-foreground after:absolute after:inset-0 after:rounded-lg after:content-['']">
        {entry.title}
      </Link>
      {entry.owner_id ? (
        <Link href={authorHref(entry.owner_id)} className="relative z-[1] truncate text-[12px] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
          {authorLabel(entry, t)}
        </Link>
      ) : (
        <span className="truncate text-[12px] text-[var(--muted-foreground)]">{authorLabel(entry, t)}</span>
      )}
      {classification && <span className="truncate text-[12px] text-[var(--muted-foreground)]">{classification}</span>}
      {entry.summary && (
        // Prototype market.html `.mk-card .ds`: two lines of the introduction.
        <p className="line-clamp-2 text-[14px] leading-relaxed text-[var(--muted-foreground)]">{entry.summary}</p>
      )}
      <span className="mt-auto flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted-foreground)]">
        {entry.difficulty && <span className="rounded-full bg-[var(--muted)] px-2 py-0.5">{nameOf(entry.difficulty)}</span>}
        <span className="inline-flex items-center gap-1">
          <Users size={12} aria-hidden />
          {t("{{count}} learners", { count: entry.learners ?? 0 })}
        </span>
        {entry.recent_learners !== undefined && (
          // Polish batch §2: on the author page, how many came in over the last week.
          <span data-testid="card-recent-learners">
            {t("{{count}} joined in the last 7 days", { count: entry.recent_learners })}
          </span>
        )}
        {rated && (
          <span className="inline-flex items-center gap-1" data-testid="card-rating"
            aria-label={t("Rated {{rating}} out of 5 by {{count}}", { rating: formatRating(entry.rating ?? 0), count: entry.rating_count })}>
            <Star size={12} aria-hidden className="text-warning" fill="currentColor" />
            <span aria-hidden>{formatRating(entry.rating ?? 0)} ({entry.rating_count})</span>
          </span>
        )}
      </span>
      {viewerId !== undefined && (
        <div className="relative z-[1] flex items-center gap-3 pt-1">
          {joined ? (
            <Link href={continueHref}
              className="inline-flex h-8 no-underline items-center rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium text-foreground hover:border-[var(--border-hover)]">
              {t("Continue studying")}
            </Link>
          ) : !mine && (
            <button type="button" disabled={joining} onClick={() => void join()}
              className="inline-flex h-8 items-center rounded-sm bg-[var(--primary)] px-3 text-[13px] font-medium text-[var(--primary-foreground)] hover:opacity-90">
              {joinLabel(entry.kind, t)}
            </button>
          )}
          {entry.listed_at ? (
            <span className="ml-auto text-[12px] text-[var(--muted-foreground)]">
              {t("Listed {{when}}", { when: formatRelativeTime(entry.listed_at, i18n.language) })}
            </span>
          ) : null}
        </div>
      )}
      {joinError && <p role="alert" className="relative z-[1] text-[12px] text-destructive">{joinError}</p>}
      <span className="absolute right-2 top-2 z-[1]">
        <FavoriteButton compact kind={entry.kind} itemId={entry.id} favorited={Boolean(entry.favorited)} onChanged={onFavoriteChanged} />
      </span>
    </div>
  );
}

/** Prototype catalog.js `MK_ACT`: the card's join button says what joining does for this kind. */
function joinLabel(kind: CatalogEntry["kind"], t: (key: string) => string): string {
  switch (kind) {
    case "practice_set":
      return t("Join practice set");
    case "book":
      return t("Add to bookshelf");
    case "knowledge_base":
      return t("Add to my materials");
    case "mastery_path":
      return t("Use this path");
    default:
      return t("Join");
  }
}
