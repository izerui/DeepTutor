"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { AI_LIMIT_PRESETS, getMyAiUsage, getSchoolAiLimit, setSchoolAiLimit, type AiUsage } from "@/lib/workbench-api";
import { notify } from "@/lib/notifications";
import { Button } from "@/shared/ui/Button";
import { Panel } from "@/shared/ui/Panel";

/** A learner's AI left today (spec 2026-11-03 batch 3 §8); nothing without a limit. */
export function AiUsageNote() {
  const { t } = useTranslation();
  const [usage, setUsage] = useState<AiUsage | null>(null);
  useEffect(() => {
    getMyAiUsage().then(setUsage).catch(() => setUsage(null));
  }, []);
  if (!usage || !usage.limit || usage.remaining_percent === null) return null;
  const low = usage.remaining_percent < 20;
  return (
    <p role="status" data-testid="ai-usage"
      className={`text-[12px] ${low ? "text-warning-foreground" : "text-[var(--muted-foreground)]"}`}>
      {usage.remaining_percent === 0
        ? t("Today's AI usage is used up. Come back tomorrow.")
        : t("AI left today: {{percent}}%", { percent: usage.remaining_percent })}
    </p>
  );
}

/** Choosing a daily AI limit: presets shown as conversations, or a number of tokens. */
export function AiLimitPicker({
  value,
  onChange,
  inheritLabel,
}: {
  /** ``undefined``: inherit (only offered with ``inheritLabel``); ``0``: no limit. */
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  inheritLabel?: string;
}) {
  const { t } = useTranslation();
  const preset = value === undefined ? "inherit" : AI_LIMIT_PRESETS.some((p) => p.tokens === value) ? String(value) : "custom";
  return (
    <span className="flex flex-wrap items-center gap-2">
      <select aria-label={t("Daily AI limit")} className="h-8 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2 text-[13px]"
        value={preset}
        onChange={(e) => {
          const next = e.target.value;
          if (next === "inherit") onChange(undefined);
          else if (next === "custom") onChange(value && value > 0 ? value : 300_000);
          else onChange(Number(next));
        }}>
        {inheritLabel && <option value="inherit">{inheritLabel}</option>}
        {AI_LIMIT_PRESETS.map((p) => <option key={p.tokens} value={String(p.tokens)}>{t(p.label)}</option>)}
        <option value="custom">{t("A number of tokens")}</option>
      </select>
      {preset === "custom" && (
        // Committed when the field is left, not at every keystroke.
        <input key={value} type="number" min={1000} max={100_000_000} step={1000} aria-label={t("Tokens per day")}
          className="h-8 w-32 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2 text-[13px]"
          defaultValue={value ?? ""}
          onBlur={(e) => {
            const next = Math.min(100_000_000, Math.max(1000, Number(e.target.value) || 1000));
            if (next !== value) onChange(next);
          }} />
      )}
    </span>
  );
}

/** The school default for learners' daily AI (administrators; batch 3 §8). */
export function AiLimitSetting({ onSaved }: { onSaved?: () => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState<number | undefined>(undefined);
  const [saved, setSaved] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getSchoolAiLimit().then((v) => { setValue(v); setSaved(v); }).catch(() => setSaved(null));
  }, []);
  if (saved === null) return null;
  const changed = value !== saved;
  return (
    <Panel title={t("Learners' daily AI limit")} data-testid="ai-limit-setting" className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-[240px] flex-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {t("The default for every learner. A learner's own setting can change it. Course lessons can always be taken.")}
        </p>
        <AiLimitPicker value={value ?? 0} onChange={(v) => setValue(v ?? 0)} />
        <Button size="sm" disabled={!changed}
          onClick={() => void setSchoolAiLimit(value ?? 0).then((v) => { setSaved(v); setError(""); onSaved?.(); notify(t("Saved"), { tone: "success" }); })
            .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)))}>
          {t("Save")}
        </Button>
      </div>
      {error && <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p>}
    </Panel>
  );
}
