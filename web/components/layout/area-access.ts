"use client";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { useHiddenWays } from "./shell-state";
import { AREA_TABS, DESTINATIONS, type DestinationKey } from "./nav-model";

/**
 * Which of an area's pages this account can open. An area stays reachable as
 * long as one of its pages is: without AI, "My learning" opens on the courses
 * and "Library" on the notebooks, so only an area with nothing to offer locks.
 */
export function useAreaAccess() {
  const { has } = useCapabilityAccess();
  const hidden = useHiddenWays();
  const allowed = (key: DestinationKey) => {
    const need = DESTINATIONS[key].requires;
    return !need || has(need);
  };
  const tabs = (area: DestinationKey) => (AREA_TABS[area] ?? []).filter((key) => !hidden.includes(key));
  const landing = (area: DestinationKey): string | null => {
    const pages = tabs(area);
    if (!pages.length) return allowed(area) ? DESTINATIONS[area].href : null;
    const first = pages.find(allowed);
    return first ? DESTINATIONS[first].href : null;
  };
  return { allowed, tabs, landing, hidden };
}
