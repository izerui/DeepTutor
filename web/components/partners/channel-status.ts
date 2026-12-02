/**
 * One reading of a channel's state, shared by the channel list's badges and
 * the active channel's status panel so the two never disagree.
 */

import type { PartnerChannelRuntimeEntry } from "@/lib/partners-api";

export type ChannelBadgeTone = "ok" | "busy" | "warn" | "bad" | "off";

export interface ChannelBadge {
  label: string;
  tone: ChannelBadgeTone;
}

type Translate = (key: string) => string;

/** Label for a listener's ``setup.status``; empty for an unknown status. */
export function channelSetupLabel(status: string | undefined, channel: string, t: Translate): string {
  switch (status) {
    case "connected":
      return t("Connected");
    case "connecting":
    case "starting":
      return t("Connecting");
    case "running":
      return t("Listener running");
    case "waiting_for_scan":
      return t("Waiting for scan");
    case "action_required":
      return channel === "weixin" ? t("Waiting for scan") : t("Configuration required");
    case "unavailable":
      return t("Unavailable");
    case "error":
      return t("Connection failed");
    case "disconnected":
      return t("Not connected");
    default:
      return "";
  }
}

function toneFor(status: string | undefined): ChannelBadgeTone {
  switch (status) {
    case "connected":
    case "running":
      return "ok";
    case "connecting":
    case "starting":
      return "busy";
    case "waiting_for_scan":
    case "action_required":
      return "warn";
    case "error":
      return "bad";
    default:
      return "off";
  }
}

/**
 * The list badge for one channel. ``runtime`` is the saved, live state;
 * ``draftEnabled`` covers a channel ticked on in the form but not yet saved.
 */
export function channelBadge({
  channel,
  available,
  runtime,
  runtimeLoaded,
  partnerRunning,
  draftEnabled,
  t,
}: {
  channel: string;
  available: boolean;
  runtime: PartnerChannelRuntimeEntry | undefined;
  /** False until the status request answered (or after it failed). */
  runtimeLoaded: boolean;
  partnerRunning: boolean;
  draftEnabled: boolean;
  t: Translate;
}): ChannelBadge {
  if (!available) return { label: t("Unavailable"), tone: "off" };
  if (!runtimeLoaded) {
    return draftEnabled
      ? { label: t("Enabled"), tone: "ok" }
      : { label: t("Not connected"), tone: "off" };
  }
  const savedEnabled = runtime?.enabled === true;
  if (!savedEnabled) {
    return draftEnabled
      ? { label: t("Not saved"), tone: "warn" }
      : { label: t("Not connected"), tone: "off" };
  }
  const status = runtime?.setup?.status;
  const label = channelSetupLabel(status, channel, t);
  if (label) return { label, tone: toneFor(status) };
  if (!partnerRunning) return { label: t("Partner stopped"), tone: "off" };
  return runtime?.running
    ? { label: t("Listener running"), tone: "ok" }
    : { label: t("Connecting"), tone: "busy" };
}

export const CHANNEL_BADGE_CLASS: Record<ChannelBadgeTone, string> = {
  ok: "bg-[var(--success-surface)] text-[var(--success-foreground)]",
  busy: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]",
  warn: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]",
  bad: "bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)] text-[var(--destructive)]",
  off: "bg-[var(--secondary)] text-[var(--muted-foreground)]",
};
