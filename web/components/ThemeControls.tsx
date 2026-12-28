"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/shared/ui/Tooltip";
import {
  getStoredThemePreference, resolveTheme, setTheme, subscribeToThemeChanges,
  type ThemeMode,
} from "@/lib/theme";

function mode(): ThemeMode {
  return getStoredThemePreference() ?? "system";
}

export function ThemePicker() {
  const { t } = useTranslation();
  const selected = useSyncExternalStore(subscribeToThemeChanges, mode, () => "system");
  const options = [["system", t("System default")], ["light", t("Light")], ["dark", t("Dark")]] as const;
  return (
    <div role="group" aria-label={t("Theme")} className="dt-theme-picker">
      {options.map(([value, label]) => (
        <button key={value} type="button" onClick={() => setTheme(value)} aria-pressed={value === selected}>
          {label}
        </button>
      ))}
    </div>
  );
}

const NEXT: Record<ThemeMode, ThemeMode> = { system: "light", light: "dark", dark: "system" };
const NAME: Record<ThemeMode, string> = { system: "System default", light: "Light", dark: "Dark" };

/** Cycles system → light → dark. The new colours spread out from the button. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const selected = useSyncExternalStore(subscribeToThemeChanges, mode, (): ThemeMode => "system");
  const next = NEXT[selected];
  const label = `${t("Theme")}: ${t(NAME[selected])}`;
  return (
    <Tooltip label={label} description={t("Switch to {{name}}", { name: t(NAME[next]) }) as string}>
    <button type="button" className="dt-hit dt-theme-toggle" data-mode={selected} aria-label={label}
      onClick={event => {
        const still = resolveTheme(next) === resolveTheme(selected);
        if (still || !document.startViewTransition || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
          setTheme(next);
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(() => setTheme(next)).ready.then(() => {
          document.documentElement.animate(
            { clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`) },
            { duration: 550, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
          );
        }).catch(() => { /* Rapid changes may skip a transition. */ });
      }}>
      <Monitor size={16} strokeWidth={1.8} aria-hidden /><Sun size={16} strokeWidth={1.8} aria-hidden /><Moon size={16} strokeWidth={1.8} aria-hidden />
    </button>
    </Tooltip>
  );
}
