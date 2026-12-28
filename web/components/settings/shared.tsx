"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/layout/FeaturePage";
import { compareSetting, controlsOf, nameControls, touchSetting, useChangedSettings } from "@/lib/changed-settings";
import type {
  CatalogProfile,
  ServiceName,
} from "@/features/settings/store/SettingsStore";
import type { AppLanguage } from "@/i18n/init";
import { getLocale } from "@/lib/datetime";

// Tailwind 3 silently drops `<color>-[var(--token)]/NN`: our tokens are hex
// literals, so it cannot split them into channels and emits no rule at all.
// Every tint, hover and ring here therefore goes through color-mix, which does
// compile. See reference: the old `focus:border` alone gave these controls no
// hover affordance and no visible focus ring.
//
// `leading-5` is load-bearing rather than decoration. Without it a control
// inherits its line height from whatever wraps it, so the same class rendered
// 34px tall inside a `text-xs` label and 39px tall next to one — two fields of
// the same kind, side by side in one grid row, at different heights and with
// their tops out of line. Height now follows the class rather than the parent.
// `block` is there for the same reason from the other side: an inline-block
// control sits on a line box, so the parent's strut left a few pixels above it
// that a control in a differently-worded column did not have.
export const fieldControlClass =
  "block min-h-10 w-full rounded-sm border border-[var(--border)] px-3 py-2.5 text-[14px] leading-5 text-[var(--foreground)] outline-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-[color-mix(in_srgb,var(--foreground)_22%,var(--border))] focus:border-[var(--ring)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ring)_16%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[var(--border)]";

export const inputClass = `${fieldControlClass} bg-transparent placeholder:text-[var(--muted-foreground)]`;

export const nativeSelectClass = `${fieldControlClass} bg-[var(--background)] cursor-pointer`;

// `appearance-none` strips the platform arrow, so `dt-select` paints one back.
export const selectClass = `${nativeSelectClass} dt-select appearance-none`;

export const selectOptionClass =
  "bg-[var(--background)] text-[var(--foreground)]";

// Nested panel inside a settings editor (provider probe, connection test, add
// form). These used to be `bg-[color-mix(in_srgb,var(--muted)_20%,transparent)]`, which Tailwind 3 compiles to
// nothing at all for a hex custom property — so the panels had no fill and the
// pages read as a stack of hairlines. color-mix does compile.
export const subPanelClass =
  "rounded-lg border border-[color-mix(in_srgb,var(--border)_60%,transparent)] bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]";

export function stringifyExtraHeaders(
  value: CatalogProfile["extra_headers"],
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

export function statusDotClass(configured: boolean, hasError: boolean): string {
  if (hasError) return "bg-destructive";
  if (configured) return "bg-success";
  return "bg-[var(--border)]";
}

/**
 * Hairline between two items of the settings status strip. Lives here rather
 * than inside the strip because items that can render nothing (MemoryUsageItem)
 * have to draw their own leading rule — otherwise hiding the item leaves a
 * dangling separator behind.
 */
export function StatusStripDivider() {
  return (
    <span
      aria-hidden
      className="hidden h-7 w-px shrink-0 bg-[color-mix(in_srgb,var(--border)_70%,transparent)] sm:block"
    />
  );
}

export function formatContextWindowSource(
  source: string | undefined,
  t: (key: string) => string,
): string {
  if (source === "manual") return t("Manual");
  if (source === "metadata") return t("Provider metadata");
  if (source === "known_model") return t("Model catalog (models.dev)");
  if (source === "default") return t("Conservative fallback (not detected)");
  return t("Unset");
}

export function formatContextWindowUpdatedAt(
  value: string | undefined,
  language: AppLanguage,
): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(getLocale(language), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function activeProfileDetail(
  profile: CatalogProfile | null,
  service: ServiceName,
  t: (key: string) => string,
): string {
  if (!profile) return t("No profile");
  if (service === "search") return profile.provider || t("No provider");
  return profile.base_url || t("No endpoint");
}

export function activeModelDetail(
  profile: CatalogProfile | null,
  model: { model?: string; name?: string } | null,
  service: ServiceName,
  t: (key: string) => string,
): string {
  if (service === "search") return profile?.provider || t("No provider");
  return model?.model || model?.name || t("No model selected");
}

// Category-label typography. English looks good with uppercase + wide tracking;
// CJK glyphs are already square blocks so we drop both and bump size a hair.
export function labelClass(
  size: "sm" | "md" | "lg",
  language: AppLanguage,
): string {
  if (language === "zh") {
    if (size === "sm") return "text-[12px] font-medium";
    if (size === "lg") return "text-[12px] font-medium";
    return "text-[12px] font-medium";
  }
  if (size === "sm")
    return "text-[12px] font-semibold uppercase tracking-[0.16em]";
  if (size === "lg") return "text-[12px] uppercase tracking-[0.16em]";
  return "text-[12px] font-semibold uppercase tracking-[0.16em]";
}

// One-row settings group used on simple pages (Appearance, Status etc.).
// Title + optional description on the left, control flushed right. Matches
// the visual rhythm used on Codex-style preferences pages.
export function SettingRow({
  title,
  description,
  control,
  instant = false,
}: {
  title: string;
  description?: string;
  control: React.ReactNode;
  /** Takes effect as soon as it is chosen, so it never counts as unsaved. */
  instant?: boolean;
}) {
  const { t } = useTranslation();
  const row = useRef<HTMLDivElement>(null);
  const page = usePathname() ?? "";
  const id = `${page}|${title}`;
  const titleId = useId();
  const [differs, setDiffers] = useState(false);
  const names = useChangedSettings();
  const changed = differs && names.includes(title);
  // Read off the controls themselves after every render: pages keep their
  // drafts in different places, the controls always show the draft.
  useEffect(() => {
    if (row.current) setDiffers(compareSetting(id, controlsOf(row.current)));
  });
  useEffect(() => {
    if (row.current) nameControls(row.current, titleId);
  });
  const touch = () => {
    if (row.current && !instant) touchSetting(id, title, controlsOf(row.current));
  };
  return (
    <div
      ref={row}
      data-setting={title}
      data-changed={changed || undefined}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      className="dt-setting flex flex-col items-start justify-between gap-3 border-t border-[var(--border-soft)] py-4 first:border-t-0 sm:flex-row sm:items-center sm:gap-6"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--foreground)]">
          <span id={titleId}>{title}</span>
          {changed ? <span className="dt-popover-in rounded-tag bg-[var(--accent)] px-1.5 text-[12px] font-medium leading-5 text-[var(--primary-hover)]">{t("Changed")}</span> : null}
        </div>
        {description && (
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {description}
          </p>
        )}
      </div>
      <div className="max-w-full shrink-0">{control}</div>
    </div>
  );
}

// Page-level section group. Title + optional description, then children.
export function SettingSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5 dt-panel !mt-0 rounded-lg px-5 pb-1.5 pt-5">
      <header className="mb-1">
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {description}
          </p>
        )}
      </header>
      {/* One white card per section (2026-12 redesign): rows inside divide
          themselves with hairlines, so the card is the only box. */}
      <div>
        {children}
      </div>
    </section>
  );
}

// Page heading shared across settings sub-pages. The global Save Draft / Apply
// toolbar (which also shows where this module persists to) lives above this, so
// each page just owns its title row.
export function SettingsPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  // The page's primary action belongs on the title row. Workspace pages used to
  // repeat a second description line just to have somewhere to hang the button,
  // which left a dead band between the heading and the content.
  actions?: React.ReactNode;
}) {
  return (
    <PageHeader title={title} description={description} action={actions} headingTour="tour-page-heading" />
  );
}
