"use client";

import {
  ALargeSmall,
  Columns2,
  Minus,
  Plus,
  RotateCcw,
  Rows3,
  SunMoon,
  Type,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/shared/ui/Tooltip";

import {
  DEFAULT_READER_DISPLAY_PREFERENCES,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  MIN_LINE_WIDTH,
  type ReaderDisplayPreferences,
} from "@/lib/reading-display-preferences";

const LINE_WIDTH_STEPS = [48, 64, 84, 104];

export function PreferenceButton({
  label,
  icon: Icon,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        onClick={onClick}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-inherit transition hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)] disabled:opacity-35 disabled:hover:bg-transparent ${
          active ? "opacity-100" : "opacity-70 hover:opacity-100"
        }`}
      >
        <Icon size={15} />
      </button>
    </Tooltip>
  );
}

/**
 * The text and native EPUB readers share one display preference contract.
 *
 * One "Text size" button on the bar, its value in its label; everything else
 * a reader tunes once (font, line width, paper, spread, reset) opens under
 * it. Seven loose icons used to make a row of their own above the page.
 */
export function ReaderDisplayControls({
  preferences,
  onChange,
  showSpread = false,
}: {
  preferences: ReaderDisplayPreferences;
  onChange: (next: Partial<ReaderDisplayPreferences>) => void;
  showSpread?: boolean;
}) {
  const { t } = useTranslation();
  const { fontSize, lineWidth, serif, readerTheme, spreadMode } = preferences;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const sizeLabel = t("Text size {{size}}", { size: fontSize });

  return (
    <div ref={rootRef} className="relative flex shrink-0 items-center">
      <Tooltip label={sizeLabel} suppressed={open}>
        <button
          type="button"
          aria-label={sizeLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-[13px] text-inherit transition hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)] lg:px-2.5 ${
            open ? "bg-[color-mix(in_srgb,currentColor_10%,transparent)]" : "opacity-80 hover:opacity-100"
          }`}
        >
          <Type size={15} />
          <span className="hidden tabular-nums lg:inline">{sizeLabel}</span>
        </button>
      </Tooltip>
      {open && (
        <div
          role="dialog"
          aria-label={t("Reading display")}
          className="absolute right-0 top-full z-50 mt-1.5 w-[252px] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2 text-[var(--foreground)] shadow-[0_20px_50px_rgba(0,0,0,.14)]"
        >
          <div className="flex items-center gap-1 px-1.5 pb-1.5">
            <span className="min-w-0 flex-1 text-[13px] font-medium">
              {t("Text size")}
            </span>
            <PreferenceButton
              label={t("Smaller text ({{percent}}%)", {
                percent: Math.round((fontSize / 16) * 100),
              })}
              icon={Minus}
              disabled={fontSize <= MIN_FONT_SIZE}
              onClick={() => onChange({ fontSize: Math.max(MIN_FONT_SIZE, fontSize - 1) })}
            />
            <span className="w-7 text-center text-[13px] tabular-nums">{fontSize}</span>
            <PreferenceButton
              label={t("Larger text ({{percent}}%)", {
                percent: Math.round((fontSize / 16) * 100),
              })}
              icon={Plus}
              disabled={fontSize >= MAX_FONT_SIZE}
              onClick={() => onChange({ fontSize: Math.min(MAX_FONT_SIZE, fontSize + 1) })}
            />
          </div>
          <div className="flex items-center justify-between gap-0.5 border-t border-[var(--border)] px-1 pt-1.5">
            <PreferenceButton
              label={serif ? t("Use sans-serif font") : t("Use serif font")}
              icon={ALargeSmall}
              active={!serif}
              onClick={() => onChange({ serif: !serif })}
            />
            <PreferenceButton
              label={t("Change line width ({{width}} characters)", { width: lineWidth })}
              icon={Rows3}
              onClick={() =>
                onChange({
                  lineWidth:
                    LINE_WIDTH_STEPS.find((width) => width > lineWidth) ??
                    MIN_LINE_WIDTH,
                })
              }
            />
            <PreferenceButton
              label={t("Change reading theme")}
              icon={SunMoon}
              active={readerTheme !== "auto"}
              onClick={() =>
                onChange({
                  readerTheme:
                    readerTheme === "auto"
                      ? "sepia"
                      : readerTheme === "sepia"
                        ? "night"
                        : "auto",
                })
              }
            />
            {showSpread && (
              <PreferenceButton
                label={
                  spreadMode === "none"
                    ? t("Switch to two-page spread")
                    : t("Switch to single-page view")
                }
                icon={Columns2}
                active={spreadMode === "auto"}
                onClick={() =>
                  onChange({ spreadMode: spreadMode === "none" ? "auto" : "none" })
                }
              />
            )}
            <PreferenceButton
              label={t("Reset reading display")}
              icon={RotateCcw}
              onClick={() => onChange(DEFAULT_READER_DISPLAY_PREFERENCES)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
