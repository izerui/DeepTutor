"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { browserStorage } from "@/shared/storage";
import { getPracticeSummary } from "@/lib/practice-api";
import { usePageCustomization } from "@/context/PageCustomizationContext";
import { STUDY_WAYS, type DestinationKey } from "./nav-model";

/* Small pieces of shell state shared by the rail, header and tab bar. */

const RAIL_COMPACT_KEY = "deeptutor.rail.compact";
const RAIL_EVENT = "deeptutor:rail-compact";

function readCompact(): boolean {
  try {
    return browserStorage.readRaw("local", RAIL_COMPACT_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeCompact(notify: () => void) {
  window.addEventListener(RAIL_EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(RAIL_EVENT, notify);
    window.removeEventListener("storage", notify);
  };
}

/** The learner's own choice to keep the rail folded on browsing pages (per machine). */
export function useRailPreference(): [boolean, (compact: boolean) => void] {
  const compact = useSyncExternalStore(subscribeCompact, readCompact, () => false);
  const set = (next: boolean) => {
    try {
      browserStorage.writeRaw("local", RAIL_COMPACT_KEY, next ? "1" : "0");
    } catch {
      /* The preference is cosmetic; without storage it lasts this page only. */
    }
    window.dispatchEvent(new Event(RAIL_EVENT));
  };
  return [compact, set];
}

/** Closes a popover on outside click, Escape and route change. */
export function usePopover(pathname: string) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const [trackedPath, setTrackedPath] = useState(pathname);
  if (trackedPath !== pathname) {
    setTrackedPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, box };
}

/** Reviews due across every workspace, refreshed on navigation; 0 when unknown. */
export function usePracticeDue(pathname: string): number {
  const [due, setDue] = useState(0);
  useEffect(() => {
    let alive = true;
    getPracticeSummary("", "*")
      .then((summary) => alive && setDue(summary.due ?? 0))
      .catch(() => alive && setDue(0));
    return () => {
      alive = false;
    };
  }, [pathname]);
  return due;
}

/**
 * The ways to learn the learner kept (page customization, "learning" page):
 * hidden ones leave the rail and the desk but stay reachable by address and
 * search. Older choices that hid the market or courses are kept as stored and
 * not applied — those are areas, not ways.
 */
export function useVisibleWays(): readonly DestinationKey[] {
  const { value } = usePageCustomization();
  const hidden = value.learning.hidden_features;
  return STUDY_WAYS.filter((key) => !hidden.includes(key));
}
