/**
 * An unfinished practice paper, kept in this tab: answers, the questions marked
 * to come back to, and the time spent. A reload or a wrong click loses nothing;
 * submitting forgets it.
 */
import { browserStorage } from "@/shared/storage";

export interface PaperDraft {
  answers: Record<string, string>;
  flags: string[];
  /** Seconds worked, pauses left out. */
  seconds: number;
}

const key = (setId: string, revision: number) => `deeptutor.paper.${setId}.${revision}`;

export function readPaperDraft(setId: string, revision: number): PaperDraft | null {
  try {
    const value = JSON.parse(browserStorage.readRaw("session", key(setId, revision)) ?? "null") as Partial<PaperDraft> | null;
    if (!value || typeof value.answers !== "object" || !value.answers) return null;
    return {
      answers: value.answers,
      flags: Array.isArray(value.flags) ? value.flags.filter((flag) => typeof flag === "string") : [],
      seconds: typeof value.seconds === "number" && value.seconds > 0 ? value.seconds : 0,
    };
  } catch {
    return null;
  }
}

export const writePaperDraft = (setId: string, revision: number, draft: PaperDraft): boolean =>
  browserStorage.writeRaw("session", key(setId, revision), JSON.stringify(draft));

export const forgetPaperDraft = (setId: string, revision: number): boolean =>
  browserStorage.removeRaw("session", key(setId, revision));
