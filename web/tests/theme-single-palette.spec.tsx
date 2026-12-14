import { readFileSync } from "node:fs";
import path from "node:path";

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ThemeScript from "@/components/ThemeScript";
import {
  THEME_STORAGE_KEY,
  initializeTheme,
  resolveTheme,
  setTheme,
  subscribeToThemeChanges,
} from "@/lib/theme";

const LEGACY_CLASSES = ["dark", "theme-glass", "theme-snow"];

function legacyClassesOnHtml() {
  return LEGACY_CLASSES.filter((name) =>
    document.documentElement.classList.contains(name),
  );
}

function runThemeScript() {
  const { container } = render(<ThemeScript />);
  const script = container.querySelector("script");
  expect(script).not.toBeNull();
  new Function(script!.innerHTML)();
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  delete document.documentElement.dataset.theme;
  vi.unstubAllGlobals();
});

describe("learning themes", () => {
  it("follows system changes unless a local preference overrides them", () => {
    const media = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal("matchMedia", () => media);
    localStorage.setItem("deeptutor-theme", "light");
    runThemeScript();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(initializeTheme()).toBe("dark");
    const stop = subscribeToThemeChanges(() => {});
    media.matches = false;
    media.dispatchEvent(new Event("change"));
    expect(document.documentElement.dataset.theme).toBe("light");
    setTheme("light");
    media.matches = true;
    media.dispatchEvent(new Event("change"));
    expect(document.documentElement.dataset.theme).toBe("light");
    setTheme("system");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(resolveTheme("snow")).toBe("light");
    stop();
  });

  it("clears palette classes left by older builds on startup", () => {
    document.documentElement.classList.add("dark", "theme-glass");
    localStorage.setItem(THEME_STORAGE_KEY, "glass");

    expect(initializeTheme()).toBe("light");
    expect(legacyClassesOnHtml()).toEqual([]);
  });

  it("switches live and accepts a legacy palette", () => {
    const seen: string[] = [];
    const unsubscribe = subscribeToThemeChanges((theme) => seen.push(theme));

    setTheme("dark");
    setTheme("glass");

    expect(legacyClassesOnHtml()).toEqual([]);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(seen).toEqual(["dark", "light"]);
    unsubscribe();
  });
});

describe("theme script before hydration", () => {
  it("paints the saved palette without replacing it", () => {
    document.documentElement.classList.add("dark", "theme-snow");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    runThemeScript();

    expect(legacyClassesOnHtml()).toEqual(["dark"]);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});

describe("appearance settings", () => {
  it("offers the same theme picker as the account menu", () => {
    const source = readFileSync(
      path.join(process.cwd(), "features", "settings", "sections", "AppearanceSettingsSection.tsx"),
      "utf8",
    );

    expect(source).not.toMatch(/ThemePreviewCard/);
    expect(source).toContain("<ThemePicker");
    expect(source).not.toMatch(/t\("Glass"\)/);
  });

  it("still initializes the palette from the app shell", () => {
    const source = readFileSync(path.join(process.cwd(), "context", "AppShellContext.tsx"), "utf8");

    expect(source).toMatch(/initializeTheme\s*\(/);
  });
});
