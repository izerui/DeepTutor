"use client";

import { PracticeHub } from "./PracticeHub";

/**
 * The mistake book at ``/learning/practice``, and the question bank alone at
 * ``/space/questions``: the same lists, open to an account without AI, whose
 * reviews and statistics are not on.
 */
export function PracticePage({ mode = "practice" }: { mode?: "practice" | "library" }) {
  return <PracticeHub library={mode === "library"} />;
}
