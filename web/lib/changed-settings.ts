"use client";

/**
 * Which settings rows differ from what is in effect (prototype settings.html:
 * a changed row is marked, and the bar at the foot counts and names them).
 *
 * Rows do not know their saved value — each page keeps its own draft — so a row
 * remembers how its controls stood when the learner first touched it and
 * compares from then on. It outlives the row, so moving between settings pages
 * keeps the count; saving or discarding forgets it all.
 */
import { useSyncExternalStore } from "react";

interface Row {
  title: string;
  before: string;
  changed: boolean;
}

const rows = new Map<string, Row>();
const listeners = new Set<() => void>();
let names: readonly string[] = [];
/** Whether the draft holds anything unsaved; without that nothing on screen is "changed". */
let pending = false;

function publish(): void {
  const next = !pending ? [] : [...rows.values()].filter((row) => row.changed).map((row) => row.title);
  if (next.join("\n") === names.join("\n")) return;
  names = next;
  for (const listener of listeners) listener();
}

/** How the controls inside a row stand now. */
export function controlsOf(root: Element): string {
  return [...root.querySelectorAll<HTMLElement>("input, select, textarea, [role=switch], [aria-pressed], [role=radio], [role=tab]")]
    .map((control) => {
      if (control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio")) return String(control.checked);
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement) return control.value;
      return control.getAttribute("aria-checked") ?? control.getAttribute("aria-pressed") ?? control.getAttribute("aria-selected") ?? "";
    })
    .join("");
}

/** A row's words are the name of its controls, for screen readers and voice control.
 * Controls that carry their own name keep it. */
export function nameControls(root: Element, titleId: string): void {
  for (const control of root.querySelectorAll<HTMLElement>("input:not([type=hidden]), select, textarea, [role=switch]")) {
    const labels = (control as HTMLInputElement).labels;
    if (control.hasAttribute("aria-label") || control.hasAttribute("aria-labelledby") || labels?.length || control.textContent?.trim() && control.matches("button")) continue;
    control.setAttribute("aria-labelledby", titleId);
  }
}

/** The learner is about to change something in this row: keep how it stood. */
export function touchSetting(id: string, title: string, now: string): void {
  if (!rows.has(id)) rows.set(id, { title, before: now, changed: false });
}

/** After any render of the row; says whether it differs. */
export function compareSetting(id: string, now: string): boolean {
  const row = rows.get(id);
  if (!row) return false;
  row.changed = row.before !== now;
  publish();
  return row.changed;
}

/** The draft became dirty, or was saved or discarded: then what is on screen is what is in effect. */
export function setSettingsPending(next: boolean): void {
  pending = next;
  if (!next) rows.clear();
  publish();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const none: readonly string[] = [];

export const useChangedSettings = (): readonly string[] => useSyncExternalStore(subscribe, () => names, () => none);
