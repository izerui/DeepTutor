/**
 * Theme utilities.
 *
 * The app ships a single warm-paper palette (defined on `:root` in
 * app/globals.css). There is no dark or alternate palette, and the OS
 * light/dark preference is ignored. The exported API is kept so existing
 * callers (settings sync, Mermaid, code blocks) keep compiling: whatever they
 * ask for resolves to the one palette.
 */

import { browserStorage } from "@/shared/storage";

/** The only palette. */
export type Theme = "light";

/**
 * Legacy stored / server values. Older builds could persist "system", "dark",
 * "glass" or "snow"; they are accepted and resolve to "light".
 */
export type ThemePreference = Theme | "system" | "dark" | "glass" | "snow";

export const THEME_STORAGE_KEY = "deeptutor-theme";

/** Classes earlier builds put on <html>; removed so no stale palette applies. */
const LEGACY_THEME_CLASSES = ["dark", "theme-glass", "theme-snow"];

type ThemeChangeListener = (theme: Theme) => void;
const themeListeners = new Set<ThemeChangeListener>();

/** Subscribe to theme changes. With one palette this only fires on setTheme. */
export function subscribeToThemeChanges(listener: ThemeChangeListener): () => void {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

/** The palette is fixed, so a stored preference never changes the result. */
export function getStoredThemePreference(): ThemePreference | null {
  return "light";
}

export function getStoredTheme(): Theme | null {
  return "light";
}

/** Persist the single palette id, overwriting any legacy value. */
export function saveThemeToStorage(_theme?: ThemePreference): boolean {
  if (typeof window === "undefined") return false;
  try {
    return browserStorage.writeRaw("local", THEME_STORAGE_KEY, "light");
  } catch {
    // localStorage may be disabled or full
    return false;
  }
}

/** The OS appearance is not followed. */
export function getSystemTheme(): Theme {
  return "light";
}

export function resolveTheme(_preference?: ThemePreference | null): Theme {
  return "light";
}

/** Clear any legacy palette class so only the `:root` tokens apply. */
export function applyThemeToDocument(_theme?: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove(...LEGACY_THEME_CLASSES);
}

export function initializeTheme(): Theme {
  applyThemeToDocument();
  return "light";
}

/** Accepts any legacy preference; always applies and stores the one palette. */
export function setTheme(_theme?: ThemePreference): void {
  applyThemeToDocument();
  saveThemeToStorage();
  themeListeners.forEach((listener) => listener("light"));
}
