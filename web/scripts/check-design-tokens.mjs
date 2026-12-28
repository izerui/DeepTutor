#!/usr/bin/env node
/**
 * 核对 DESIGN.md、原型、产品代码三方的设计取值是否一致。
 *
 *   node scripts/check-design-tokens.mjs                    # 全部检查，有不一致时退出码 1
 *   node scripts/check-design-tokens.mjs --write            # 先按 DESIGN.md 重新生成预览页的参数块，再检查
 *   node scripts/check-design-tokens.mjs --prototype-only   # 只查原型和预览页（改原型阶段用）
 *   node scripts/check-design-tokens.mjs --all              # 列出全部问题（默认只列前 400 条）
 *
 * 检查这些事：
 *   1. 原型 assets/base.css 的两套颜色变量与 DESIGN.md 逐个一致；html/css/js 里出现的颜色都在 colors 里；
 *   2. 原型里的字号都在 typography 里，圆角都在 rounded 档位里（胶囊 999px、圆形 50%）；
 *   3. 原型和代码的文案不出现「暂无」、按钮不写「确定」；
 *   4. 预览页 design-preview.html 的参数块与 DESIGN.md 同步；
 *   5. web/app/globals.css 里与规范对应的颜色变量，取值和 DESIGN.md 一致（对照表见 PALETTE_GROUPS）；
 *   6. 产品代码（web 下的 ts/tsx/css）：类名里不写色值、不用组件库的彩色（red-600 之类）、
 *      其余地方出现的颜色在 DESIGN.md 里（品牌标志、用户自选色板除外）、字号在层级里且不小于 12px、不用衬线体、
 *      圆角类名用规范档位（rounded-sm / rounded-lg …，与 DESIGN.md 同名同值）。
 *
 * DESIGN.md 开头的 YAML 只用到「键: 值」和缩进嵌套，这里用一个小解析器读，不引入依赖。
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(WEB, "..");
const PROTO = join(ROOT, "docs/design/prototype");
const PREVIEW = join(PROTO, "design-preview.html");
const WRITE = process.argv.includes("--write");
const PROTOTYPE_ONLY = process.argv.includes("--prototype-only");

/** 原型工具本身（左下角的状态切换条）的样式不属于产品界面 */
const PROTOTYPE_CHROME_LINE = /^\s*\.proto\b/;

/** 原型 base.css 的变量 → DESIGN.md colors 键。浅色在 :root，深色在 :root[data-theme="dark"]（DESIGN.md 的 theme-dark） */
const PROTO_TOKEN_MAP = {
  bg: "canvas", card: "surface", "muted-2": "surface-subtle", muted: "surface-muted", "ctl-hover": "control-hover",
  accent: "accent", "accent-2": "accent-soft", "border-soft": "line-soft", border: "line", input: "line-input",
  "line-hover": "line-hover", "accent-line": "accent-line", "accent-line-strong": "accent-line-strong",
  "filter-set": "filter-set-line", "avatar-line": "avatar-line", fg: "ink", "fg-2": "ink-secondary", mfg: "ink-muted",
  primary: "primary", "primary-hover": "primary-hover", "primary-disabled": "primary-disabled", brand: "brand",
  "on-primary": "on-primary", ok: "success", "ok-bg": "success-soft", "ok-line": "success-line", warn: "warning",
  err: "error", "err-bg": "error-soft", "err-line": "error-line", dark: "surface-dark", "dark-2": "surface-dark-raised",
  "line-dark": "line-dark", "on-dark": "on-dark", "on-dark-muted": "on-dark-muted", "on-dark-accent": "on-dark-accent",
  "s-calc": "chart-orange", "s-linalg": "chart-coffee", "s-prob": "chart-honey", "s-eng": "chart-brick",
  "s-other": "chart-other", bar: "chart-bar",
};

/** DESIGN.md colors 键 → globals.css 变量名（一个取值可以有几个用途不同的变量） */
const PALETTE_GROUPS = {
  canvas: "background", surface: "card popover surface-raised",
  ink: "foreground card-foreground popover-foreground secondary-foreground accent-foreground",
  "ink-secondary": "ink-secondary ink-tag", "ink-muted": "muted-foreground faint",
  primary: "primary", "primary-hover": "primary-hover", "primary-disabled": "primary-disabled",
  "on-primary": "primary-foreground destructive-foreground", brand: "brand ring",
  "surface-subtle": "sidebar surface-subtle surface-hover inset bubble-user",
  "surface-muted": "muted secondary surface-well", "control-hover": "control-hover",
  accent: "accent selected fresh-tag", "accent-soft": "accent-soft fresh warning-surface",
  "line-soft": "border-soft inset-border", line: "border", "line-input": "input", "line-hover": "border-hover",
  "accent-line": "accent-line warning-line", "accent-line-strong": "accent-line-strong",
  "filter-set-line": "filter-set", "avatar-line": "avatar-line",
  success: "success success-foreground", "success-soft": "success-surface", "success-line": "success-line",
  warning: "warning warning-foreground fresh-text",
  error: "destructive error-text", "error-soft": "error-soft", "error-line": "error-line",
  "chart-orange": "chart-orange", "chart-coffee": "chart-coffee", "chart-honey": "chart-honey",
  "chart-brick": "chart-brick", "chart-other": "chart-other", "chart-bar": "chart-bar",
  "surface-dark": "surface-dark", "surface-dark-raised": "surface-dark-raised", "line-dark": "line-dark",
  "on-dark": "on-dark", "on-dark-muted": "on-dark-muted", "on-dark-accent": "on-dark-accent",
  "success-on-dark": "success-on-dark",
};
const themeAliases = Object.entries(PALETTE_GROUPS).flatMap(([token, names]) =>
  names.split(" ").map(name => [`--${name}`, token]));

/** Hue 190°–300° with clear saturation: the blue/violet family DESIGN.md rules out. */
function isBlueViolet(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max === 0 || (max - min) / max < 0.3 || max - min < 40) return false;
  const d = max - min;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return h >= 190 && h <= 300;
}

function parseFrontMatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error("DESIGN.md 开头没有 --- 包起来的参数块");
  const root = {};
  const stack = [{ indent: -1, obj: root }];
  for (const raw of m[1].split("\n")) {
    const line = raw.replace(/\s+#.*$/, "");
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const indent = line.match(/^ */)[0].length;
    const kv = line.trim().match(/^([^:]+):\s*(.*)$/);
    if (!kv) continue;
    while (stack.at(-1).indent >= indent) stack.pop();
    const parent = stack.at(-1).obj;
    const key = kv[1].trim();
    const val = kv[2].trim();
    if (val === "") {
      parent[key] = {};
      stack.push({ indent, obj: parent[key] });
    } else {
      parent[key] = val.replace(/^"(.*)"$/, "$1");
    }
  }
  return root;
}

function flatten(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "object") Object.assign(out, flatten(v, key));
    else out[key] = v;
  }
  return out;
}

const SKIP_DIRS = new Set(["node_modules", ".next", "shots", "public", "tests", "__tests__", "test-results", "playwright-report", "fonts", "generated", "refs"]);
/**
 * 产品代码里允许出现规范外颜色的文件：第三方品牌的标志（渠道、AI 厂商），颜色属于对方品牌，不归本规范管。
 * 新增例外要写清理由。
 */
const BRAND_FILES = new Set([
  "web/components/partners/ChannelIcon.tsx",
  "web/components/agents/agent-icons.tsx",
  // AI 生成的图示用的配色坡道（生成提示词按这些类名出图），属于学习内容，不是界面
  "web/components/visualize/svg-theme.css",
]);
/**
 * 用户自己挑的颜色（任务、日历、笔记本、课程封面、伙伴头像、笔记文字色、阅读纸色）保留原有取值，
 * 在代码里用注释圈出来：单行写 design:user-palette，多行写 design:user-palette-start … design:user-palette-end。
 */
const USER_PALETTE = /design:user-palette(?!-end)/;
function walk(dir, ext) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) || e.name.startsWith(".next") ? [] : walk(p, ext);
    return ext.test(e.name) ? [p] : [];
  });
}

const tokens = parseFrontMatter(readFileSync(join(ROOT, "DESIGN.md"), "utf8"));
const colors = flatten(tokens.colors);
const colorSet = new Set(Object.values(colors).map((v) => v.toUpperCase()));
const sizeSet = new Set(Object.values(tokens.typography ?? {}).map((t) => t.fontSize));
const radiusNames = new Set(Object.keys(tokens.rounded ?? {}));
const radiusPx = new Set(Object.values(tokens.rounded ?? {}).map((v) => Number.parseFloat(v)));
/** 六位、带透明度的八位；三位只认 CSS 取值里的写法，不把脚本里的 "#add" 当颜色 */
const HEX = /#[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?\b|(?<=[:,(]\s?|\s)#[0-9A-Fa-f]{3}(?=[;,)\s}])/g;
const fullHex = (c) => (c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c.slice(0, 7)).toUpperCase();
/** 某一套主题里的取值；深色没单独写的与浅色同值 */
const themed = (mode, token) => (mode === "dark" && colors[`theme-dark.${token}`]) || colors[token];

/** 文案规范（DESIGN.md「Voice & Content Strategy」）：不写「暂无」、按钮不写「确定」 */
function copyProblems(line) {
  const out = [];
  if (line.includes("暂无")) out.push("文案「暂无…」改成「还没有…」");
  if (/>\s*确定\s*</.test(line) || /:\s*"确定"/.test(line)) out.push("按钮不写「确定」，写说明结果的动词短语");
  return out;
}

if (WRITE) {
  if (!PROTOTYPE_ONLY) {
    const file = join(WEB, "app/globals.css");
    const blocks = ["light", "dark"].map(mode => {
      const selector = mode === "light" ? ":root" : ':root[data-theme="dark"]';
      const declarations = themeAliases.map(([name, token]) =>
        `    ${name}: ${themed(mode, token)};`);
      return `  ${selector} {\n    color-scheme: ${mode};\n${declarations.join("\n")}\n  }`;
    });
    const css = readFileSync(file, "utf8");
    writeFileSync(file, css.replace(/(\/\* PALETTES:BEGIN \*\/\n)[\s\S]*?(  \/\* PALETTES:END \*\/)/,
      `$1${blocks.join("\n\n")}\n$2`));
  }
  const data = {
    colors,
    typography: tokens.typography,
    rounded: tokens.rounded,
    spacing: Object.fromEntries(Object.entries(flatten(tokens.spacing)).filter(([, v]) => /px$/.test(v))),
  };
  const html = readFileSync(PREVIEW, "utf8");
  const next = html.replace(
    /(\/\* TOKENS:BEGIN[^\n]*\*\/\n)[\s\S]*?(\n\/\* TOKENS:END \*\/)/,
    `$1const TOKENS = ${JSON.stringify(data, null, 2)};$2`,
  );
  writeFileSync(PREVIEW, next);
}

const problems = [];

// 1：原型的颜色变量逐个对照 DESIGN.md
const protoCss = readFileSync(join(PROTO, "assets/base.css"), "utf8");
const protoBlocks = {
  light: protoCss.match(/:root \{[\s\S]*?\n\}/)?.[0] ?? "",
  dark: protoCss.match(/:root\[data-theme="dark"\] \{ color-scheme[\s\S]*?\n\}/)?.[0] ?? "",
};
for (const [mode, block] of Object.entries(protoBlocks)) {
  for (const [name, token] of Object.entries(PROTO_TOKEN_MAP)) {
    const v = block.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{3,6})\\b`))?.[1];
    if (!v && mode === "dark" && !colors[`theme-dark.${token}`]) continue;
    if (!v || fullHex(v) !== themed(mode, token)?.toUpperCase())
      problems.push(`docs/design/prototype/assets/base.css ${mode} --${name} 与 DESIGN.md colors.${token} 不一致`);
  }
}

// 2–3：原型
for (const file of walk(PROTO, /\.(html|css|js)$/)) {
  const rel = relative(ROOT, file);
  const isPreview = rel.endsWith("design-preview.html");
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (PROTOTYPE_CHROME_LINE.test(line)) return;
      for (const c of line.match(HEX) ?? []) {
        if (!colorSet.has(fullHex(c))) problems.push(`${rel}:${i + 1} 颜色 ${c} 不在 DESIGN.md 里`);
      }
      for (const [, size] of line.matchAll(/font(?:-size)?:\s*(?:\d{3} )?([\d.]+px)/g)) {
        if (!sizeSet.has(size)) problems.push(`${rel}:${i + 1} 字号 ${size} 不在 DESIGN.md 的字号层级里`);
      }
      for (const [, raw] of line.matchAll(/border-radius:\s*([^;}"`']+)/g)) {
        const v = raw.trim();
        if (v === "999px" || v === "50%" || v.startsWith("var(") || v.startsWith("${")) continue;
        const bad = (v.match(/[\d.]+px/g) ?? []).filter((x) => !radiusPx.has(Number.parseFloat(x)));
        if (bad.length) problems.push(`${rel}:${i + 1} 圆角 ${v} 不在 DESIGN.md 的圆角档位里（胶囊用 999px）`);
      }
      if (!isPreview) for (const c of copyProblems(line)) problems.push(`${rel}:${i + 1} ${c}`);
    });
}

// 4：预览页参数块
const preview = readFileSync(PREVIEW, "utf8");
for (const [k, v] of Object.entries(colors)) {
  if (!preview.includes(`"${k}": "${v}"`)) {
    problems.push(`design-preview.html 的参数块没有 colors.${k}，运行 --write 重新生成`);
    break;
  }
}

if (!PROTOTYPE_ONLY) {
  // 5：代码颜色变量
  const css = readFileSync(join(WEB, "app/globals.css"), "utf8");
  const light = css.match(/:root\s*\{[^}]*--background:[\s\S]*?\n {2}\}/)?.[0] ?? "";
  const dark = css.match(/:root\[data-theme="dark"\]\s*\{[^}]*--background:[\s\S]*?\n {2}\}/)?.[0] ?? "";
  for (const [mode, block] of Object.entries({ light, dark })) {
    for (const [name, token] of themeAliases) {
      const actual = block.match(new RegExp(`\\s${name}:\\s*(#[0-9a-fA-F]{6});`))?.[1];
      if (!actual || actual.toUpperCase() !== themed(mode, token)?.toUpperCase())
        problems.push(`globals.css ${mode} ${name} 与 DESIGN.md colors.${token} 不一致，运行 --write 重新生成`);
    }
  }
  if (/\s--info(-foreground|-surface)?:/.test(css)) problems.push("globals.css 还有 --info 系列变量（DESIGN.md 不用信息蓝）");

  // 6：产品代码
  const PALETTE =
    /(?<![\w-])(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline|decoration|placeholder|accent|caret)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g;
  for (const file of walk(WEB, /\.(tsx?|css)$/).filter((f) => !/\.(test|spec)\.|\/scripts\//.test(f))) {
    const rel = relative(ROOT, file);
    const brand = BRAND_FILES.has(rel);
    let inPalette = false;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (/design:user-palette-start/.test(line)) inPalette = true;
        if (/design:user-palette-end/.test(line)) inPalette = false;
        const userPalette = inPalette || USER_PALETTE.test(line);
        for (const m of line.matchAll(/[a-z]+-\[#[0-9A-Fa-f]{3,8}\]/g)) {
          problems.push(`${rel}:${i + 1} 类名 ${m[0]} 写死了色值，改用颜色变量`);
        }
        for (const m of line.matchAll(PALETTE)) {
          problems.push(`${rel}:${i + 1} 类名 ${m[0]} 用了组件库的颜色，改用规范里的颜色变量`);
        }
        // 注释里的色值（说明旧取值）和 issue 编号（#641）不算；三位色值只认引号里或 CSS 冒号后的写法
        if (!brand && !userPalette && !/^\s*(\/\/|\*|\/\*)/.test(line)) {
          const code = line.replace(/\/\/ .*$|\/\*.*?\*\//g, "");
          for (const m of code.matchAll(/#[0-9A-Fa-f]{6}\b|(?<=["'`]|:\s?)#[0-9A-Fa-f]{3}(?=["'`;\s])/g)) {
            if (!colorSet.has(fullHex(m[0]))) problems.push(`${rel}:${i + 1} 颜色 ${m[0]} 不在 DESIGN.md 里`);
          }
          // rgb() 写法不对照色板，但不能是蓝紫色（DESIGN.md 不用蓝紫色表示信息或强调）
          for (const m of code.matchAll(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/g)) {
            if (isBlueViolet(+m[1], +m[2], +m[3])) problems.push(`${rel}:${i + 1} 颜色 ${m[0]}) 是蓝紫色，改用规范里的颜色变量`);
          }
        }
        // 圆角类名只查组件代码（.ts/.tsx）：档位名和 DESIGN.md 一致，不写数值、不写不带档位的 rounded
        if (/\.tsx?$/.test(file) && !/^\s*(\/\/|\*|\/\*)/.test(line)) {
          for (const m of line.matchAll(/(?<![\w[./-])rounded(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(?:-([a-z0-9]+)|-\[([^\]]+)\])?(?![\w[-])/g)) {
            const [whole, name, arb] = m;
            const ok = arb !== undefined ? arb === "inherit" || arb.startsWith("var(") : name !== undefined && (radiusNames.has(name) || name === "none");
            if (!ok) problems.push(`${rel}:${i + 1} 圆角 ${whole} 不在规范档位里，用 rounded-{${[...radiusNames].join("|")}}`);
          }
        }
        if (/\.tsx?$/.test(file) && /(?<![\w-])font-serif(?![\w-])/.test(line) && !/serif \?/.test(line)) problems.push(`${rel}:${i + 1} 用了衬线体，全站只用 Geist（阅读器里读者自选的除外）`);
        // 说明文字只有一种灰（ink-muted，4.5:1 刚够）；再调淡就看不清
        if (/\.tsx?$/.test(file) && /text-(?:\[color-mix\(in_srgb,var\(--muted-foreground\)_(?!0%)|muted-foreground\/\d)/.test(line)) problems.push(`${rel}:${i + 1} 说明文字被调淡了，直接用 text-[var(--muted-foreground)]`);
        // text-[0px] 是隐藏文字的写法，不算字号
        for (const [, size] of line.matchAll(/text-\[([\d.]+px)\]|font-size:\s*([\d.]+px)/g).map((m) => [m[0], m[1] ?? m[2]])) {
          if (size !== "0px" && !sizeSet.has(size)) problems.push(`${rel}:${i + 1} 字号 ${size} 不在 DESIGN.md 的字号层级里（最小 12px）`);
        }
        if (!/^\s*(\/\/|\*|\/\*)/.test(line)) for (const c of copyProblems(line)) problems.push(`${rel}:${i + 1} ${c}`);
      });
  }
  for (const file of walk(join(WEB, "locales"), /\.json$/)) {
    const rel = relative(ROOT, file);
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        for (const c of copyProblems(line)) problems.push(`${rel}:${i + 1} ${c}`);
      });
  }
}

const n = (o) => Object.keys(flatten(o ?? {})).length;
console.log(
  `DESIGN.md：${Object.keys(colors).length} 个颜色、${Object.keys(tokens.typography ?? {}).length} 个字号层级、${n(tokens.rounded)} 档圆角、${Object.keys(tokens.components ?? {}).length} 个组件`,
);
if (problems.length) {
  const KINDS = [
    ["原型或预览页", (p) => p.startsWith("docs/") || p.startsWith("design-preview")],
    ["代码颜色变量（globals.css）", (p) => p.startsWith("globals.css")],
    ["类名写死色值", (p) => p.includes("写死了色值")],
    ["组件库彩色", (p) => p.includes("组件库的颜色")],
    ["规范外的颜色", (p) => p.includes("不在 DESIGN.md 里") && p.includes("颜色")],
    ["规范外或过小的字号", (p) => p.includes("字号")],
    ["文案（暂无 / 确定）", (p) => p.includes("文案") || p.includes("按钮不写")],
  ];
  console.log("\n按类型：");
  for (const [name, fit] of KINDS) {
    const k = problems.filter(fit).length;
    if (k) console.log(`  ${name}：${k}`);
  }
  console.log(`\n发现 ${problems.length} 处不一致：`);
  for (const p of process.argv.includes("--all") ? problems : problems.slice(0, 400)) console.log(`  - ${p}`);
  if (problems.length > 400) console.log(`  …另有 ${problems.length - 400} 处`);
  process.exit(1);
}
console.log(PROTOTYPE_ONLY ? "原型、预览页与 DESIGN.md 一致。" : "原型、预览页、代码颜色变量、产品代码都与 DESIGN.md 一致。");
