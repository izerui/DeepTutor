"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";

import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { READING_HOME, READING_MATERIALS } from "@/lib/learning-routes";
import { scopedUrl } from "@/lib/workspace-scope";

/** The library's two ways to look at one's material: every item, or the collections one reads in. */
export function LibraryViews({ view, materials, collections }: { view: "materials" | "collections"; materials?: number; collections?: number }) {
  const { t } = useTranslation();
  const tabs = [
    { key: "materials", href: READING_MATERIALS, label: t("Material library"), count: materials },
    { key: "collections", href: READING_HOME, label: t("Collections"), count: collections },
  ] as const;
  return (
    <nav aria-label={t("Reading material") as string} className={`${SEGMENT_TRACK_CLASS} mb-3`}>
      {tabs.map((tab) => (
        <Link key={tab.key} href={scopedUrl(tab.href)} aria-current={view === tab.key ? "page" : undefined} className={`inline-flex items-center gap-1.5 ${segmentTabClass(view === tab.key)}`}>
          {tab.label}
          {tab.count === undefined ? null : <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
