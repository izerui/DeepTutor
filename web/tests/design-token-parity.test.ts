import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

const css = fs.readFileSync(
  path.resolve(process.cwd(), "app/globals.css"),
  "utf8",
);
// Single warm-paper palette: only :root publishes tokens.
const selectors = [":root"];
const retiredPalettes = [".dark", ".theme-snow", ".theme-glass"];
const requiredTokens = [
  "--background",
  "--foreground",
  "--card",
  "--primary",
  "--muted",
  "--destructive",
  "--success",
  "--success-surface",
  "--warning",
  "--warning-surface",
  "--inset",
  "--error-soft",
  "--surface-raised",
  "--shadow-raised",
];

test("no retired palette blocks remain", () => {
  for (const selector of retiredPalettes) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.doesNotMatch(
      css,
      new RegExp(`(^|[\\s,}])${escaped}\\s*[{,]`, "m"),
      `retired palette ${selector} is still defined`,
    );
  }
});

test("the palette publishes the complete semantic token contract", () => {
  for (const selector of selectors) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const block =
      css.match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`))?.[1] ?? "";
    assert.ok(block, `missing theme block ${selector}`);
    for (const token of requiredTokens) {
      assert.match(
        block,
        new RegExp(`${token}\\s*:`),
        `${selector} is missing ${token}`,
      );
    }
  }
});

test("there is no info blue (DESIGN.md: colour only means a state)", () => {
  assert.doesNotMatch(css, /--info(-foreground|-surface)?\s*:/);
});

test("reduced-motion and keyboard focus policies are global", () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /--motion-fast:\s*120ms/);
  assert.match(css, /--motion-base:\s*180ms/);
  assert.match(css, /--motion-slow:\s*240ms/);
});
