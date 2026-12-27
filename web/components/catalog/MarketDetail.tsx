"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { pageActionClass } from "@/components/layout/FeaturePage";
import { getCatalogItem, type CatalogEntry, type CatalogItemDetail } from "@/lib/catalog-api";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";

import { authorHref, authorLabel, catalogError, formatDay, itemHref, kindLabel, openHref } from "./catalog-format";
import { CatalogPreview } from "./CatalogPreview";
import { JoinButton } from "./JoinButton";
import { formatRating } from "./Reviews";

/**
 * The chosen market item beside the list: what it is, who made it, what is in
 * it, and the one button that joins or continues it. Reviews, announcements
 * and the author's tools stay on its full page.
 */
export function MarketDetail({
  entry,
  nameOf,
  classificationOf,
  onChanged,
}: {
  entry: CatalogEntry;
  nameOf: (id: string) => string;
  classificationOf?: (entry: CatalogEntry) => string;
  /** Joining changes the row too. */
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const [item, setItem] = useState<CatalogItemDetail | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    getCatalogItem(entry.kind, entry.id).then((next) => {
      setItem(next);
      setError("");
    }).catch((err) => setError(catalogError(err, t)));
  }, [entry.kind, entry.id, t]);
  useEffect(load, [load]);
  const classification = classificationOf?.(entry);
  const facts: [string, string][] = [
    ...(entry.learners ? [[t("In use by"), t("{{count}} learners", { count: entry.learners })] as [string, string]] : []),
    ...(entry.rating != null && (entry.rating_count ?? 0) > 0
      ? [[t("Rating"), t("{{rating}} ({{count}} reviews)", { rating: formatRating(entry.rating), count: entry.rating_count })] as [string, string]]
      : []),
    ...(classification ? [[t("Classification"), classification] as [string, string]] : []),
    ...(entry.difficulty ? [[t("Difficulty"), nameOf(entry.difficulty)] as [string, string]] : []),
    ...(entry.listed_at ? [[t("Listed on"), formatDay(entry.listed_at)] as [string, string]] : []),
  ];
  return (
    <div className="dt-change" data-testid="market-detail">
      <DetailHead
        title={entry.title}
        meta={
          <>
            {kindLabel(entry.kind, t)}
            {" · "}
            {entry.owner_id ? <Link href={authorHref(entry.owner_id)} className="hover:text-[var(--primary)] hover:underline">{authorLabel(entry, t)}</Link> : authorLabel(entry, t)}
          </>
        }
      >
        {item ? (
          <>
            <JoinButton item={item} onChanged={() => { load(); onChanged(); }} />
            {item.open && <Link href={openHref(item.open)} className={pageActionClass("primary")}>{t("Open")}</Link>}
          </>
        ) : error ? null : <span className="dt-sk h-10 w-28" />}
        <Link href={itemHref(entry.kind, entry.id)} className={pageActionClass("secondary")}>{t("Full introduction")}</Link>
      </DetailHead>
      {error && <p role="alert" className="px-5 pt-4 text-[13px] text-destructive">{error}</p>}
      {entry.summary && (
        <DetailSection title={t("Introduction")}>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-[var(--ink-secondary)]">{entry.summary}</p>
        </DetailSection>
      )}
      <DetailSection title={t("About it")}>
        <dl className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-2 text-[13px]">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-[var(--muted-foreground)]">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </DetailSection>
      {item?.preview ? (
        <DetailSection title={t("What is in it")}>
          <CatalogPreview kind={item.kind} itemId={item.id} preview={item.preview} canTry={Boolean(item.can_try)} />
        </DetailSection>
      ) : null}
      {(item?.tags.length ?? 0) > 0 && (
        <DetailSection title={t("Tags")}>
          <p className="flex flex-wrap gap-1.5">
            {item?.tags.map((name) => (
              <Link key={name} href={`/market?tag=${encodeURIComponent(name)}`} className="dt-tag inline-flex h-[22px] items-center bg-[var(--muted)] px-2 text-[12px] font-medium hover:bg-[var(--control-hover)]">{name}</Link>
            ))}
          </p>
        </DetailSection>
      )}
    </div>
  );
}
