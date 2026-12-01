import { readFileSync } from "node:fs";
import path from "node:path";

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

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
});

describe("single warm-paper palette", () => {
  it("resolves every legacy preference to the one palette", () => {
    for (const legacy of ["system", "dark", "glass", "snow", "light", null] as const) {
      expect(resolveTheme(legacy)).toBe("light");
    }
  });

  it("clears palette classes left by older builds on startup", () => {
    document.documentElement.classList.add("dark", "theme-glass");
    localStorage.setItem(THEME_STORAGE_KEY, "glass");

    expect(initializeTheme()).toBe("light");
    expect(legacyClassesOnHtml()).toEqual([]);
  });

  it("never applies a dark palette, even when asked for a legacy one", () => {
    const seen: string[] = [];
    const unsubscribe = subscribeToThemeChanges((theme) => seen.push(theme));

    setTheme("dark");
    setTheme("glass");

    expect(legacyClassesOnHtml()).toEqual([]);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(seen).toEqual(["light", "light"]);
    unsubscribe();
  });
});

describe("theme script before hydration", () => {
  it("removes stale palette classes and stores the single palette", () => {
    document.documentElement.classList.add("dark", "theme-snow");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    runThemeScript();

    expect(legacyClassesOnHtml()).toEqual([]);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});

describe("appearance settings", () => {
  it("does not offer a theme picker", () => {
    const source = readFileSync(
      path.join(process.cwd(), "features", "settings", "sections", "AppearanceSettingsSection.tsx"),
      "utf8",
    );

    expect(source).not.toMatch(/ThemePreviewCard/);
    expect(source).not.toMatch(/updateTheme/);
    expect(source).not.toMatch(/t\("Glass"\)/);
  });

  it("still initializes the palette from the app shell", () => {
    const source = readFileSync(path.join(process.cwd(), "context", "AppShellContext.tsx"), "utf8");

    expect(source).toMatch(/initializeTheme\s*\(/);
  });
});
