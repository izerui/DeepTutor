"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useAreaAccess } from "./area-access";
import { AREA_TABS, DESTINATIONS, type DestinationKey } from "./nav-model";

/**
 * Underlined tabs (DESIGN.md「分段和页签」): different content under one title.
 * The underline slides to the chosen tab. Each tab is a link or a button; the
 * row scrolls sideways when it does not fit.
 */
export function UnderTabs({
  label,
  items,
  className = "",
}: {
  label: string;
  items: readonly { key: string; label: ReactNode; count?: number | null; active: boolean; href?: string; onSelect?: () => void; id?: string }[];
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const current = items.find((item) => item.active)?.key ?? "";
  const shape = items.map((item) => `${item.key}${item.count ?? ""}`).join("|");
  useLayoutEffect(() => {
    const box = row.current;
    const mark = ink.current;
    if (!box || !mark) return;
    const place = () => {
      const tab = box.querySelector<HTMLElement>("[data-current]");
      mark.hidden = !tab;
      if (tab) Object.assign(mark.style, { transform: `translateX(${tab.offsetLeft}px)`, width: `${tab.offsetWidth}px` });
    };
    place();
    const active = box.querySelector<HTMLElement>("[data-current]");
    if (active && box.scrollWidth > box.clientWidth) {
      const bounds = box.getBoundingClientRect();
      const target = active.getBoundingClientRect();
      box.scrollLeft += Math.min(0, target.left - bounds.left) + Math.max(0, target.right - bounds.right);
    }
    const frame = requestAnimationFrame(() => mark.setAttribute("data-ready", ""));
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    watch?.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      watch?.disconnect();
    };
  }, [current, shape]);
  const linked = items.some((item) => item.href);
  const content = (item: (typeof items)[number]) => (
    <>
      {item.label}
      {item.count == null ? null : <span className="dt-tab-count">{item.count}</span>}
    </>
  );
  return (
    <div ref={row} role={linked ? "navigation" : "tablist"} aria-label={label} className={`dt-under-tabs ${className}`}>
      {items.map((item) => {
        const shared = { "data-current": item.active || undefined, className: "dt-under-tab" };
        return item.href ? (
          <Link key={item.key} href={item.href} scroll={false} aria-current={item.active ? "page" : undefined} {...shared}>
            {content(item)}
          </Link>
        ) : (
          <button key={item.key} id={item.id} type="button" role="tab" aria-selected={item.active} onClick={item.active ? undefined : item.onSelect} {...shared}>
            {content(item)}
          </button>
        );
      })}
      <span ref={ink} hidden aria-hidden="true" className="dt-tab-ink" />
    </div>
  );
}

/** The area whose first-level page this is ("/learning/books" → My learning); null anywhere deeper. */
export function useAreaHome(): DestinationKey | null {
  const pathname = usePathname();
  const area = (Object.keys(AREA_TABS) as DestinationKey[]).find((key) =>
    AREA_TABS[key]?.some((page) => DESTINATIONS[page].href === pathname || DESTINATIONS[page].also?.test(pathname)),
  );
  return area ?? null;
}

/** An area's pages as tabs under its title. Pages the account cannot open are left out. */
export function AreaTabs({ area }: { area: DestinationKey }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { allowed, tabs } = useAreaAccess();
  const pages = tabs(area).filter(allowed);
  if (pages.length < 2) return null;
  return (
    <UnderTabs
      label={t(DESTINATIONS[area].label) as string}
      className="mt-4"
      items={pages.map((key) => {
        const page = DESTINATIONS[key];
        return {
          key,
          label: t(page.tab ?? page.label),
          href: page.href,
          active: page.href === pathname || Boolean(page.also?.test(pathname)) || (key === "reading" && pathname.startsWith("/learning/")),
        };
      })}
    />
  );
}
