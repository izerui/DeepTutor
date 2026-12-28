"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useSyncExternalStore, type ComponentPropsWithoutRef } from "react";
import { useTranslation } from "react-i18next";

import { destinationFor } from "./nav-model";

/* What the browser tab says (DESIGN.md「Layout」): the thing on screen, the place it
 * is in, the product — "极限第 3 关专练 · 练习卷 · DeepTutor". The place comes from the
 * nav map; the thing is whatever the page's main heading reads. */
let named: { owner: string; text: string } | null = null;
const listeners = new Set<() => void>();

function publish(owner: string, text: string | null) {
  if (text ? named?.owner === owner && named.text === text : named?.owner !== owner) return;
  named = text ? { owner, text } : null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Names the browser tab after something other than the main heading. */
export function usePageName(text: string | null) {
  const owner = useId();
  useEffect(() => publish(owner, text), [owner, text]);
  useEffect(() => () => publish(owner, null), [owner]);
}

/** The one main heading of a page; the browser tab carries the same words.
 * `silent` is for a heading that does not say what the page is (a greeting, an
 * area's shared name). */
export function PageTitle({ silent = false, children, ...props }: ComponentPropsWithoutRef<"h1"> & { silent?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const owner = useId();
  // After every render: a heading's words often arrive later than the heading.
  useEffect(() => publish(owner, silent ? null : heading.current?.textContent?.trim() || null));
  useEffect(() => () => publish(owner, null), [owner]);
  return (
    // eslint-disable-next-line no-restricted-syntax -- this is the one place
    <h1 ref={heading} {...props}>
      {children}
    </h1>
  );
}

const PLACES: Record<string, string> = { "/login": "Sign in", "/register": "Create account" };

/** Mounted once, in the root layout. */
export function DocumentTitle() {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "";
  const thing = useSyncExternalStore(subscribe, () => named?.text ?? null, () => null);
  const label = PLACES[pathname] ?? destinationFor(pathname)?.label;
  const place = label ? (t(label) as string) : null;
  const title = [PLACES[pathname] || thing === place ? null : thing, place, "DeepTutor"].filter(Boolean).join(" · ");
  // Rendered, not assigned: React keeps this element current through navigation
  // and streaming. The layout's metadata must not set a title as well.
  return <title>{title}</title>;
}
