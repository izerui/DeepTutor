"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AdminNav } from "@/components/catalog/AdminNav";
import { AiLimitSetting } from "@/components/home/AiUsage";
import { FeaturePage } from "@/components/layout/FeaturePage";
import { LearningErrorState } from "@/components/learning/LearningShell";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { errorText } from "@/lib/server-message";
import { getAiOverview, type AiOverview } from "@/lib/workbench-api";
import { Panel, Readout } from "@/shared/ui/Panel";
import { StackChart, type StackRow } from "@/shared/ui/StackChart";
import { useAddressState } from "@/shared/ui/address-state";

type Range = "7" | "30";

/** Administration › AI usage: how much the platform asks a day, who ran out, and the default limit. */
export function AdminQuotaPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n?.language ?? "en";
  const [address, setAddress] = useAddressState(["range"]);
  const range: Range = address.range === "30" ? "30" : "7";
  const setRange = (next: Range) => setAddress({ range: next === "7" ? "" : next });
  const [loaded, setLoaded] = useState<{ range: Range; data: AiOverview } | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true;
    getAiOverview(Number(range)).then(
      (data) => alive && (setLoaded({ range, data }), setError("")),
      (reason) => alive && setError(errorText(reason, t)),
    );
    return () => {
      alive = false;
    };
  }, [range, refresh, t]);
  const again = () => setRefresh((value) => value + 1);

  const data = loaded?.data;
  const compact = useMemo(() => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }), [locale]);
  const today = data?.days[data.days.length - 1];
  const learners = data?.accounts.filter((row) => row.limit > 0) ?? [];
  const out = learners.filter((row) => row.used >= row.limit).length;
  const people = today?.people ?? 0;
  const spent = (today?.learners ?? 0) + (today?.admins ?? 0);
  const rows = useMemo<StackRow[]>(() => {
    const short = new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric" });
    const full = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", weekday: "long" });
    return (data?.days ?? []).map((day, index, all) => {
      const at = new Date(`${day.day}T12:00:00`);
      const now = index === all.length - 1;
      return { key: day.day, label: now ? t("Today") : short.format(at), full: full.format(at), now, values: { learners: day.learners, admins: day.admins } };
    });
  }, [data, locale, t]);

  return (
    <FeaturePage>
      <AdminNav />
      {error ? <LearningErrorState message={error} onRetry={again} /> : null}
      <Readout
        className="mb-4"
        loading={!data && !error}
        cells={[
          { key: "spent", label: t("Used today"), value: compact.format(spent), unit: t("tokens"), detail: t("Learners and administrators together") },
          { key: "people", label: t("People who used AI today"), value: people, detail: t("Of {{count}} accounts", { count: data?.accounts.length ?? 0 }) },
          { key: "out", label: t("Used up their share"), value: out, detail: learners.length ? t("They can go on tomorrow") : t("Nobody has a limit") },
          { key: "mean", label: t("Average per person"), value: people ? compact.format(Math.round(spent / people)) : "—", unit: people ? t("tokens") : undefined, detail: t("Of those who used it today") },
        ]}
      />
      <Panel
        title={t("AI used each day")}
        action={
          <SegmentedTabs
            items={[{ key: "7", label: t("Last 7 days") }, { key: "30", label: t("Last 30 days") }]}
            value={range}
            onChange={setRange}
          />
        }
      >
        {data ? (
          <div className="dt-change" key={loaded?.range}>
            <StackChart
              label={t("AI used each day")}
              rows={rows}
              series={[
                { key: "learners", label: t("Learners"), color: "var(--chart-orange)" },
                { key: "admins", label: t("Administrators"), color: "var(--chart-coffee)" },
              ]}
              format={(value) => t("{{count}} tokens", { count: value })}
              hint={t("Click to hide or show; Shift-click to keep only this one")}
            />
          </div>
        ) : <span className="dt-sk block h-[210px] w-full" />}
      </Panel>
      <AiLimitSetting onSaved={again} />
      <p className="mt-3 text-[13px] text-[var(--muted-foreground)]">
        {t("Counted per learner per day. Once it is used up, requests that need a model stop until the next day.")}{" "}
        {t("A single learner's limit can be set in User Management.")}{" "}
        <Link href="/admin/users" className="dt-link">{t("User Management")}</Link>
      </p>
    </FeaturePage>
  );
}
