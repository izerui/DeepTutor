import { browserStorage } from "@/shared/storage";

export type Theme = "light" | "dark";
export type ThemeMode = Theme | "system";
export type ThemePreference = ThemeMode | "glass" | "snow";

// The previous single-palette build wrote "light" on every page load.
export const THEME_STORAGE_KEY = "deeptutor-theme-v2";
const query = "(prefers-color-scheme: dark)";
const listeners = new Set<(theme: Theme) => void>();
let transient: ThemeMode | undefined;
let media: MediaQueryList | undefined;

export function normalizeTheme(value: ThemePreference): ThemeMode {
  return value === "glass" || value === "snow" ? "light" : value;
}

export function getStoredThemePreference(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  if (transient) return transient;
  try {
    const mode = browserStorage.readRaw("local", THEME_STORAGE_KEY);
    if (mode === "light" || mode === "dark" || mode === "system") return mode;
    if (mode === "glass" || mode === "snow") return "light";
    if (browserStorage.readRaw("local", "deeptutor-theme") === "dark") return "dark";
  } catch { /* A private browser can block storage. */ }
  return null;
}

export function getSystemTheme(): Theme {
  return typeof window !== "undefined" && window.matchMedia?.(query).matches ? "dark" : "light";
}

export function resolveTheme(preference?: ThemePreference | null): Theme {
  return !preference || preference === "system" ? getSystemTheme() : preference === "dark" ? "dark" : "light";
}

export function getStoredTheme(): Theme | null {
  const mode = getStoredThemePreference();
  return mode ? resolveTheme(mode) : null;
}

export function saveThemeToStorage(theme: ThemePreference = "system"): boolean {
  if (typeof window === "undefined") return false;
  try {
    return browserStorage.writeRaw("local", THEME_STORAGE_KEY, normalizeTheme(theme));
  } catch {
    return false;
  }
}

export function applyThemeToDocument(theme: Theme = resolveTheme(getStoredThemePreference())) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("theme-glass", "theme-snow");
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
}

export function initializeTheme(): Theme {
  const theme = resolveTheme(getStoredThemePreference());
  applyThemeToDocument(theme);
  return theme;
}

function refresh() {
  const theme = initializeTheme();
  listeners.forEach(listener => listener(theme));
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
  transient = undefined;
  refresh();
}

export function subscribeToThemeChanges(listener: (theme: Theme) => void) {
  if (!listeners.size && typeof window !== "undefined") {
    media = window.matchMedia?.(query);
    media?.addEventListener?.("change", refresh);
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size && typeof window !== "undefined") {
      media?.removeEventListener?.("change", refresh);
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function setTheme(theme: ThemePreference = "system") {
  transient = saveThemeToStorage(theme) ? undefined : normalizeTheme(theme);
  refresh();
}
