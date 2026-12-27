"use client";

import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
import { ListPage } from "@/components/layout/ListPage";
import { handleFlags, listFlags, type FlagAction, type FlagGroup } from "@/lib/catalog-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";

import { catalogError, formatDay, itemHref, kindLabel, STATUS_TONE, statusLabel } from "./catalog-format";
import { flagReasonLabel } from "./ReportForm";

const REASON_MAX = 500;
const keyOf = (group: Pick<FlagGroup, "kind" | "id" | "review_user_id">) => `${group.kind}:${group.id}:${group.review_user_id}`;

/** One reported item or review: what was reported, by how many and why, and the decision. */
function FlagDetail({ group, onDone }: { group: FlagGroup; onDone: () => void }) {
  const { t } = useTranslation();
  const [takingDown, setTakingDown] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const trimmed = reason.trim();
  const canTakeDown = group.target === "item" && (group.status === "listed" || group.status === "unlisted");

  const run = async (action: FlagAction, why = "") => {
    setBusy(true);
    setError("");
    try {
      await handleFlags(group, action, why);
      onDone();
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="flag-detail">
      <DetailHead
        title={group.target === "review" ? t("A review of “{{title}}”", { title: group.title }) : group.title}
        meta={[kindLabel(group.kind, t), group.author ? t("By {{name}}", { name: group.author }) : "", t("Reported {{count}} times", { count: group.count })].filter(Boolean).join(" · ")}
      >
        <span className={`self-center rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS_TONE[group.status] ?? ""}`}>{statusLabel(group.status, t)}</span>
        {(group.status === "listed" || group.status === "unlisted") && (
          <Link href={itemHref(group.kind, group.id)} className="dt-link self-center">{t("Open in the market")}</Link>
        )}
      </DetailHead>
      {group.review && (
        <DetailSection title={t("The review")}>
          <blockquote className="text-[13px] leading-relaxed" data-testid="flag-review">
            <p className="text-[12px] text-[var(--muted-foreground)]">
              {group.review.author || t("Learner")}
              {group.review.stars ? ` · ${t("{{count}} of 5 stars", { count: group.review.stars })}` : ""}
            </p>
            {group.review.exists ? (
              group.review.text ? <p className="whitespace-pre-line">{group.review.text}</p> : null
            ) : (
              <p className="text-[var(--muted-foreground)]">{t("This review was already deleted.")}</p>
            )}
          </blockquote>
        </DetailSection>
      )}
      <DetailSection title={t("What was reported")}>
        <dl className="mb-3 flex flex-wrap gap-2 text-[12px]">
          {Object.entries(group.reasons).map(([reasonKey, count]) => (
            <div key={reasonKey} className="rounded-full bg-[var(--muted)] px-2 py-0.5">
              <dt className="inline">{flagReasonLabel(reasonKey, t)}</dt>
              <dd className="inline">{` · ${count}`}</dd>
            </div>
          ))}
        </dl>
        <ul className="divide-y divide-[var(--border-soft)] text-[13px]" aria-label={t("Reported content")}>
          {group.reports.map((report, index) => (
            <li key={index} className="py-2 first:pt-0 last:pb-0">
              <p className="text-[12px] text-[var(--muted-foreground)]">
                {report.reporter || t("Learner")} · {flagReasonLabel(report.reason, t)} · {formatDay(report.created_at)}
              </p>
              {report.note && <p className="whitespace-pre-line">{report.note}</p>}
            </li>
          ))}
        </ul>
      </DetailSection>
      <fieldset disabled={busy} className="dt-detail-foot">
        {takingDown ? (
          <>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium">{t("Why is it taken out of the market?")}</span>
              <textarea autoFocus className={`${inputClass} h-20 py-2`} value={reason} maxLength={REASON_MAX} placeholder={t("Say what has to change")}
                onChange={(e) => setReason(e.target.value)} />
            </label>
            {!trimmed && <p className="text-[12px] text-[var(--muted-foreground)]">{t("A reason is required; the author sees it.")}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primaryClass} disabled={!trimmed} onClick={() => void run("take_down", trimmed)}>
                {t("Take out of the market")}
              </button>
              <button type="button" className={actionClass} onClick={() => setTakingDown(false)}>{t("Cancel")}</button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            {canTakeDown && (
              <button type="button" className={primaryClass} onClick={() => setTakingDown(true)}>{t("Take out of the market")}</button>
            )}
            {group.target === "review" && group.review?.exists && (
              <button type="button" className={primaryClass}
                onClick={() => void confirmAction(t("Delete this review?"), t("Delete review")).then((yes): unknown => yes && run("delete_review"))}>
                {t("Delete review")}
              </button>
            )}
            <button type="button" className={actionClass} onClick={() => void run("dismiss")}>{t("Dismiss the reports")}</button>
          </div>
        )}
        <p className="text-[12px] text-[var(--muted-foreground)]">{t("Whoever reported it is told what you decided.")}</p>
        {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      </fieldset>
    </div>
  );
}

/** Audit fix B §1: the open reports, one row per reported item or review, the most reported first. */
export function FlagQueue({ header, onChanged }: { header?: ReactNode; onChanged?: () => void }) {
  const { t, i18n } = useTranslation();
  const [groups, setGroups] = useState<FlagGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let alive = true;
    listFlags()
      .then((next) => alive && (setGroups(next), setError(null)))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [refresh, t]);

  const columns = useMemo<Column<FlagGroup>[]>(() => [
    {
      key: "title", header: t("Content"), sort: (row) => row.title,
      cell: (row) => <NameCell title={row.title} detail={`${kindLabel(row.kind, t)} · ${row.target === "review" ? t("A review") : t("Content")}`} />,
    },
    {
      key: "why", header: t("Why"), hideBelow: "lg", phone: "second",
      cell: (row) => <span className="text-[13px] text-[var(--muted-foreground)]">{Object.keys(row.reasons).map((reason) => flagReasonLabel(reason, t)).join(", ")}</span>,
    },
    {
      key: "count", header: t("Reports"), align: "right", phone: "end", sort: (row) => row.count,
      cell: (row) => <span className="rounded-full bg-destructive-soft px-2 py-0.5 text-[12px] font-medium text-destructive-text">{row.count}</span>,
    },
    {
      key: "at", header: t("First reported"), align: "right", hideBelow: "xl", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]",
      sort: (row) => row.first_at, cell: (row) => (row.first_at ? formatRelativeTime(row.first_at, i18n?.language) : "—"),
    },
  ], [i18n?.language, t]);

  return (
    <div className="contents" data-testid="flag-queue">
      <ListPage
        header={header}
        title={t("Reported content")}
        label={t("Reported content")}
        storageKey="flags"
        rowTestId="flag-row"
        loading={groups === null && !error}
        error={error}
        onRetry={() => setRefresh((value) => value + 1)}
        rows={groups ?? []}
        rowKey={keyOf}
        columns={columns}
        search={{ placeholder: t("Search a title or an author"), text: (row) => [row.title, row.author] }}
        detail={(row) => (
          <FlagDetail group={row} onDone={() => {
            setRefresh((value) => value + 1);
            onChanged?.();
          }} />
        )}
        empty={{
          icon: <ShieldCheck size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("Nothing is reported"),
          description: t("When a learner reports something in the market, you are told and it appears here."),
        }}
      />
    </div>
  );
}
