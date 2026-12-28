import { isAppLanguage, normalizeLanguage, type AppLanguage, type ResponseLanguage } from "@/i18n/languages";
import {
  hasStoredLanguage,
  hasStoredResponseLanguage,
  readStoredLanguage,
  resolveResponseLanguage,
} from "./app-shell-storage";

/**
 * Which language to open in. One order, everywhere:
 *
 *   1. what the account chose
 *   2. what this browser remembers
 *   3. the browser's own language
 *   4. English
 *
 * Only a choice is remembered. A default — the server's or ours — must never be
 * written into the browser, or the next sign-in takes it for the user's wish.
 */
export interface SavedLanguages {
  language?: unknown;
  response_language?: unknown;
  /** The values belong to the signed-in account. Absent on older backends. */
  personal?: boolean;
  /** A language was chosen there; false means `language` is only the default. */
  language_set?: boolean;
}

export interface LanguageDecision {
  language: AppLanguage;
  response: ResponseLanguage;
  /** Worth remembering in this browser. */
  remember: boolean;
  /** The account has no language yet: save this one, so what is written for it matches. */
  saveToAccount: boolean;
}

/** The first of the browser's languages the interface has, with the exact tag for answers (zh-TW). */
export function browserLanguage(
  tags: readonly string[] = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]),
): { language: AppLanguage; tag: string } | null {
  for (const tag of tags) {
    if (!tag) continue;
    const language = normalizeLanguage(tag);
    // normalizeLanguage answers "en" for anything it does not know.
    if (language !== "en" || /^en\b/i.test(tag)) return { language, tag };
  }
  return null;
}

/** What to open in before, or without, an answer from the server. */
export function localLanguage(): Pick<LanguageDecision, "language" | "response"> {
  if (hasStoredLanguage()) {
    const language = readStoredLanguage();
    return { language, response: resolveResponseLanguage(null, language) };
  }
  const own = browserLanguage();
  return { language: own?.language ?? "en", response: resolveResponseLanguage(own?.tag, own?.language) };
}

/** Null keeps what is already shown. */
export function decideLanguage(saved: SavedLanguages): LanguageDecision | null {
  if (!isAppLanguage(saved.language)) return null;
  const stored = hasStoredLanguage() ? readStoredLanguage() : null;
  const fromServer = {
    language: saved.language,
    response: resolveResponseLanguage(
      typeof saved.response_language === "string" ? saved.response_language : null,
      saved.language,
    ),
  };
  if (saved.personal === undefined) {
    // An older backend cannot say whose values these are: fill in only what is missing.
    if (stored && hasStoredResponseLanguage()) return null;
    return { ...fromServer, language: stored ?? fromServer.language, remember: true, saveToAccount: false };
  }
  if (!saved.personal) {
    // Nobody is signed in: the reader's own browser says more than the deployment's default.
    if (stored) return null;
    const own = browserLanguage();
    return own
      ? { language: own.language, response: resolveResponseLanguage(own.tag, own.language), remember: false, saveToAccount: false }
      : { ...fromServer, remember: false, saveToAccount: false };
  }
  if (saved.language_set) return { ...fromServer, remember: true, saveToAccount: false };
  // A remembered "en" may be the default an earlier version wrote down, so the
  // browser's language decides; anything else can only have been chosen.
  if (stored && stored !== "en") {
    return { language: stored, response: resolveResponseLanguage(null, stored), remember: true, saveToAccount: true };
  }
  const own = browserLanguage();
  const language = own?.language ?? stored ?? "en";
  return { language, response: resolveResponseLanguage(own?.tag, language), remember: true, saveToAccount: true };
}
