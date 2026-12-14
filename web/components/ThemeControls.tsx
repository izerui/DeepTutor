"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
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

export function ThemeToggle() {
  const { t } = useTranslation();
  const active = useSyncExternalStore(subscribeToThemeChanges, () => resolveTheme(mode()), () => "light");
  const label = `${t("Theme")}: ${active === "dark" ? t("Light") : t("Dark")}`;
  return (
    <Tooltip label={label}>
    <button type="button" className="dt-theme-toggle" aria-label={label}
      onClick={event => {
        const next = active === "dark" ? "light" : "dark";
        if (!document.startViewTransition || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
          setTheme(next);
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(() => setTheme(next)).ready.then(() => {
          document.documentElement.animate(
            { clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`) },
            { duration: 380, easing: "ease-out", pseudoElement: "::view-transition-new(root)" },
          );
        }).catch(() => { /* Rapid changes may skip a transition. */ });
      }}>
      <Sun size={18} aria-hidden /><Moon size={18} aria-hidden />
    </button>
    </Tooltip>
  );
}
