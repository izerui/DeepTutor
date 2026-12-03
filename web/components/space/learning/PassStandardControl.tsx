"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { updateMasteryPassStandard, type MasteryTopic, type PassStandard } from "@/lib/learning-api";

/** ``explain``: what the tutor asks of an explanation under this standard (2026-11-03). */
export const PASS_STANDARDS: { value: PassStandard; label: string; hint: string; explain: string }[] = [
  {
    value: "relaxed",
    label: "Relaxed",
    hint: "Two right answers pass; one mistake rarely sets you back.",
    explain: "An explanation passes when its core idea is right.",
  },
  {
    value: "standard",
    label: "Standard",
    hint: "Two right answers in a row pass; after a mistake, three more.",
    explain: "An explanation passes when its main points are there without clear mistakes.",
  },
  {
    value: "strict",
    label: "Strict",
    hint: "Three right answers in a row pass; after a mistake, five more.",
    explain: "An explanation must be complete and accurate to pass.",
  },
];

/**
 * How strict the scored mastery check is on this path. The learner picks it on
 * their own path; on a published path it is its author's and read-only.
 * Explanation-type objectives are judged by the tutor and are not affected.
 */
export function PassStandardControl({
  topic,
  locked,
  onSaved,
}: {
  topic: MasteryTopic;
  locked: boolean;
  onSaved: (next: MasteryTopic) => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = topic.pass_standard ?? "strict";
  const selected = PASS_STANDARDS.find((item) => item.value === current) ?? PASS_STANDARDS[2];

  const choose = async (value: PassStandard) => {
    if (value === current || busy) return;
    setBusy(true);
    setError("");
    try {
      onSaved(await updateMasteryPassStandard(topic.path_id, value));
    } catch {
      setError(t("Could not save the pass standard. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-1.5 text-[12px]">
      <div className="flex flex-wrap items-center gap-2">
        <span id="pass-standard-label" className="font-medium text-[var(--foreground)]">
          {t("Pass standard")}
        </span>
        {locked ? (
          <span className="rounded-xs bg-[var(--muted)] px-2 py-0.5 font-medium text-[var(--foreground)]">
            {t(selected.label)}
            <span className="ml-1.5 font-normal text-[var(--muted-foreground)]">· {t("Set by its author")}</span>
          </span>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby="pass-standard-label"
            className="inline-flex rounded-sm border border-[var(--border)] bg-[var(--card)] p-0.5"
          >
            {PASS_STANDARDS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={item.value === current}
                disabled={busy}
                onClick={() => void choose(item.value)}
                className={`h-7 rounded-xs px-2.5 font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_40%,transparent)] disabled:opacity-60 ${
                  item.value === current
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        )}
        {busy && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin text-[var(--muted-foreground)]" />}
      </div>
      <p className="text-[12px] text-[var(--muted-foreground)]">
        {t(selected.hint)} {t(selected.explain)}
        {!locked && (
          <> {t("If you published this path, learners get the new standard with your next update.")}</>
        )}
      </p>
      {error && (
        <p role="alert" className="text-[12px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
