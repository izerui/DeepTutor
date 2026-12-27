export type ReadingAgeMode = "early" | "young" | "older" | "default";

type ReadingAgeInput = {
  learnerMode: boolean;
  profileAge?: number | null;
};

/** Keep a profile age private to the host; extensions only see their usual action input. */
export function resolveReadingAgeMode({
  learnerMode,
  profileAge,
}: ReadingAgeInput): ReadingAgeMode {
  if (!learnerMode) return "default";
  if (
    typeof profileAge === "number" &&
    Number.isInteger(profileAge) &&
    profileAge >= 3 &&
    profileAge <= 120
  ) {
    if (profileAge <= 6) return "early";
    if (profileAge <= 9) return "young";
    if (profileAge <= 12) return "older";
    return "default";
  }
  return "default";
}

export const PRIMARY_READING_ACTIONS = [
  "read_aloud:read",
  "vocabulary:explain",
  "quiz:start",
] as const;

export function primaryReadingActionRank(key: string): number {
  return PRIMARY_READING_ACTIONS.findIndex((candidate) => candidate === key);
}

const baseButton =
  "inline-flex min-w-[88px] flex-1 items-center justify-center gap-1.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 disabled:opacity-50";

const adultButton =
  "h-8 rounded-sm border-[var(--border)] bg-[var(--card)] px-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]";

const learnerButtons: Record<Exclude<ReadingAgeMode, "default">, string> = {
  early:
    "min-h-14 min-w-[112px] w-max flex-none flex-col gap-0.5 rounded-lg border-2 px-3 py-1 text-xs font-semibold leading-tight max-sm:min-w-0 max-sm:w-0 max-sm:flex-1 max-sm:px-1 motion-safe:animate-[dt-reading-button-enter_220ms_ease-out_both] motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
  young:
    "min-h-12 min-w-[100px] w-max flex-none rounded-lg border-2 px-3 text-sm font-semibold max-sm:min-w-0 max-sm:w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:px-1 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[.98]",
  older:
    "min-h-11 w-max flex-none rounded-lg border px-3 text-sm font-medium max-sm:min-w-0 max-sm:w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:px-1 motion-safe:transition-transform motion-safe:active:scale-[.99]",
};

const tones: Record<Exclude<ReadingAgeMode, "default">, Record<string, string>> = {
  early: {
    "read_aloud:read": "border-highlight-green bg-highlight-green/30 text-foreground hover:bg-highlight-green/50",
    "vocabulary:explain": "border-highlight-yellow bg-highlight-yellow/30 text-foreground hover:bg-highlight-yellow/50",
    "quiz:start": "border-highlight-violet bg-highlight-violet/30 text-foreground hover:bg-highlight-violet/50",
  },
  young: {
    "read_aloud:read": "border-highlight-green bg-highlight-green/30 text-foreground hover:bg-highlight-green/50",
    "vocabulary:explain": "border-highlight-yellow bg-highlight-yellow/30 text-foreground hover:bg-highlight-yellow/50",
    "quiz:start": "border-highlight-violet bg-highlight-violet/30 text-foreground hover:bg-highlight-violet/50",
  },
  older: {
    "read_aloud:read": "border-highlight-green bg-highlight-green/30 text-foreground hover:bg-highlight-green/50",
    "vocabulary:explain": "border-highlight-yellow bg-highlight-yellow/30 text-foreground hover:bg-highlight-yellow/50",
    "quiz:start": "border-highlight-violet bg-highlight-violet/30 text-foreground hover:bg-highlight-violet/50",
  },
};

export function readingActionClass(mode: ReadingAgeMode, key: string): string {
  if (mode === "default") return `${baseButton} ${adultButton}`;
  const tone = tones[mode][key];
  return tone ? `${baseButton} ${learnerButtons[mode]} ${tone}` : `${baseButton} ${adultButton}`;
}
