/** @type {import('tailwindcss').Config} */
/**
 * Theme colours live in CSS variables that hold whole colour values (`#f1ede2`,
 * and `rgba(255,255,255,0.06)` in the glass theme) rather than channel
 * triplets. Tailwind cannot fold an opacity modifier into such a value, so it
 * dropped the declaration entirely: `bg-muted/70` and every
 * `bg-[var(--muted)]/70` in the tree emitted no rule at all, which is why the
 * sidebars had no hover state, no text hierarchy and no surface tint.
 *
 * `color-mix` gives the modifier somewhere to land. At full opacity it
 * resolves to the variable untouched, so existing utilities keep their exact
 * colour, and it composes correctly with the variables that already carry an
 * alpha of their own.
 */
const alpha = name => `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`

module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './features/**/*.{js,ts,jsx,tsx,mdx}',
    './shared/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/reading-age-presentation.ts',
  ],
  theme: {
    // Tailwind's own steps, plus `rail`: below it the left navigation is a
    // drawer (DESIGN.md "Layout"). In size order, so later steps win.
    screens: { sm: '640px', md: '768px', rail: '861px', lg: '1024px', side: '1081px', xl: '1280px', '2xl': '1536px' },
    // Radius tiers are named and sized exactly as DESIGN.md `rounded:`.
    // There is no bare `rounded`: pick a tier. Pills use `rounded-full`.
    borderRadius: {
      none: '0px',
      xxs: '2px',
      xs: '4px',
      tag: '6px',
      sm: '8px',
      md: '10px',
      lg: '12px',
      xl: '16px',
      full: '9999px',
    },
    extend: {
      fontFamily: {
        // Geist (bundled, app/fonts) for Latin and digits, then the system CJK
        // sans faces. `serif` is only the reader's own font choice while
        // reading; no part of the interface uses it (DESIGN.md "Typography").
        sans: [
          'var(--font-sans)',
          'PingFang SC',
          'Hiragino Sans GB',
          'Source Han Sans SC',
          'Noto Sans SC',
          'Microsoft YaHei',
          'sans-serif',
        ],
        serif: ['Songti SC', 'STSong', 'Source Han Serif SC', 'SimSun', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
      },
      colors: {
        border: alpha('--border'),
        input: alpha('--input'),
        ring: alpha('--ring'),
        background: alpha('--background'),
        foreground: alpha('--foreground'),
        primary: {
          DEFAULT: alpha('--primary'),
          foreground: alpha('--primary-foreground'),
          hover: alpha('--primary-hover'),
          disabled: alpha('--primary-disabled'),
        },
        brand: alpha('--brand'),
        sidebar: alpha('--sidebar'),
        chart: {
          orange: alpha('--chart-orange'),
          coffee: alpha('--chart-coffee'),
          honey: alpha('--chart-honey'),
          brick: alpha('--chart-brick'),
          other: alpha('--chart-other'),
          bar: alpha('--chart-bar'),
        },
        secondary: {
          DEFAULT: alpha('--secondary'),
          foreground: alpha('--secondary-foreground'),
        },
        destructive: {
          DEFAULT: alpha('--destructive'),
          foreground: alpha('--destructive-foreground'),
          soft: alpha('--error-soft'),
          line: alpha('--error-line'),
          text: alpha('--error-text'),
        },
        muted: {
          DEFAULT: alpha('--muted'),
          foreground: alpha('--muted-foreground'),
        },
        accent: {
          DEFAULT: alpha('--accent'),
          foreground: alpha('--accent-foreground'),
          soft: alpha('--accent-soft'),
          line: alpha('--accent-line'),
        },
        popover: {
          DEFAULT: alpha('--popover'),
          foreground: alpha('--popover-foreground'),
        },
        card: {
          DEFAULT: alpha('--card'),
          foreground: alpha('--card-foreground'),
        },
        success: {
          DEFAULT: alpha('--success'),
          foreground: alpha('--success-foreground'),
          surface: alpha('--success-surface'),
          line: alpha('--success-line'),
        },
        warning: {
          DEFAULT: alpha('--warning'),
          foreground: alpha('--warning-foreground'),
          surface: alpha('--warning-surface'),
          line: alpha('--warning-line'),
        },
        ink: {
          secondary: alpha('--ink-secondary'),
          tag: alpha('--ink-tag'),
          faint: alpha('--faint'),
        },
        well: alpha('--surface-well'),
        highlight: {
          yellow: alpha('--highlight-yellow'),
          green: alpha('--highlight-green'),
          blue: alpha('--highlight-blue'),
          pink: alpha('--highlight-pink'),
          violet: alpha('--highlight-violet'),
          coral: alpha('--highlight-coral'),
          mint: alpha('--highlight-mint'),
          camel: alpha('--highlight-camel'),
          oat: alpha('--highlight-oat'),
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
}
