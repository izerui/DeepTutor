"use client";

import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "@/features/settings/store/SettingsStore";
import { setSettingsPending, useChangedSettings } from "@/lib/changed-settings";
import Tooltip from "@/shared/ui/Tooltip";

/** How many names the bar spells out before "and more". */
const NAMED = 2;

/**
 * What is not saved, and the one place to save it (prototype `savebar`): it
 * rises when something changed, counts and names the changed rows, and goes
 * when there is nothing left to save.
 */
export function SettingsToolbar() {
  const { t } = useTranslation();
  const { draftState, saving, applying, saveDraft, applyCatalog, discardDraft, toast } = useSettings();
  const changed = useChangedSettings();
  const busy = saving || applying;
  const clean = draftState === "clean";
  useEffect(() => {
    setSettingsPending(!clean);
  }, [clean]);
  if (clean)
    return toast ? <p role="status" className="dt-savebar !min-w-0 !py-2.5 !pr-4">{toast}</p> : null;
  const listed = changed.slice(0, NAMED).join(t("source list separator"));
  return (
    <div data-tour="tour-actions" role="region" aria-label={t("Unsaved changes")} className="dt-savebar">
      <div className="flex min-w-0 flex-1 items-start gap-2.5" role="status">
        <i aria-hidden="true" className="mt-[7px] size-[7px] shrink-0 rounded-full bg-[var(--on-dark-accent)]" />
        <span className="min-w-0">
          <span className="block text-[14px]">
            {draftState === "saved"
              ? t("Draft not applied yet")
              : changed.length
                ? changed.length > NAMED
                  ? t("{{count}} not saved: {{names}} and more", { count: changed.length, names: listed })
                  : t("{{count}} not saved: {{names}}", { count: changed.length, names: listed })
                : t("Unsaved changes")}
          </span>
          {toast ? <span className="block text-[12px] text-[var(--on-dark-muted)]">{toast}</span> : null}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={discardDraft} disabled={busy} className="dt-savebar-quiet">{t("Discard")}</button>
        <Tooltip label={t("Store these changes without putting them into effect.")} side="top">
          <button type="button" onClick={() => void saveDraft()} disabled={busy || draftState !== "unsaved"} className="dt-savebar-quiet">
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            {t("Save draft")}
          </button>
        </Tooltip>
        <button type="button" onClick={applyCatalog} disabled={busy}
          className="dt-action inline-flex h-9 items-center gap-1.5 rounded-sm bg-[var(--primary)] px-3.5 text-[14px] font-medium text-[var(--primary-foreground)] disabled:opacity-50">
          {applying ? <Loader2 size={14} className="animate-spin" /> : null}
          {t("Apply changes")}
        </button>
      </div>
    </div>
  );
}
