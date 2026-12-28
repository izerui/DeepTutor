"use client";

import { CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import {
  approveListing,
  classifyListing,
  getReviewItem,
  listReviewListed,
  listReviewQueue,
  listReviewReturned,
  rejectListing,
  relistHandedOver,
  takeDownListing,
  type CatalogEntry,
  type ReviewItem,
} from "@/lib/catalog-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { notify } from "@/lib/notifications";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { useAddressState } from "@/shared/ui/address-state";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";

import { AdminNav } from "./AdminNav";
import { authorLabel, catalogError, formatDay, itemHref, kindLabel, STATUS_TONE, statusLabel } from "./catalog-format";
import { CatalogPreview } from "./CatalogPreview";
import { FlagQueue } from "./FlagQueue";
import { TagInput } from "./TagInput";
import { TaxonomyPicker } from "./TaxonomyPicker";
import { useTaxonomy } from "./useTaxonomy";

export const REASON_MAX = 500;

function eventLabel(action: string, t: (key: string) => string): string {
  switch (action) {
    case "submitted":
      return t("Submitted");
    case "approved":
      return t("Approved");
    case "listed":
      return t("Listed");
    case "rejected":
      return t("Not approved");
    case "taken_down":
      return t("Removed by the platform");
    case "unlisted":
      return t("Taken out of the market");
    case "relisted":
      return t("Put back");
    case "cancelled":
      return t("Request withdrawn");
    case "closed":
      return t("Closed by the author");
    case "author_deleted":
      return t("Taken out of the market: the author's account was deleted");
    default:
      return action;
  }
}

/**
 * Platform batch 2 §8.3: an administrator corrects the stages, subjects,
 * difficulty and tags of a listing in the market; never its title, summary or content.
 */
export function ClassificationEditor({
  item,
  onSaved,
  onCancel,
}: {
  item: CatalogEntry;
  onSaved: (next: CatalogEntry) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const { taxonomy, error: taxonomyError } = useTaxonomy();
  const [fields, setFields] = useState({
    stages: item.stages ?? [],
    subjects: item.subjects ?? [],
    grades: item.grades ?? [],
    difficulty: item.difficulty ?? "",
    tags: item.tags ?? [],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      onSaved(await classifyListing(item.kind, item.id, fields));
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setBusy(false);
    }
  };
  return (
    <fieldset disabled={busy} className="space-y-3 rounded-lg border border-[var(--border)] p-3" data-testid="classification-editor">
      <legend className="px-1 text-[13px] font-medium">{t("Edit classification")}</legend>
      {taxonomy ? (
        <TaxonomyPicker
          taxonomy={taxonomy}
          value={{ stages: fields.stages, subjects: fields.subjects, grades: fields.grades, difficulty: fields.difficulty }}
          onChange={(next) => setFields({ ...fields, ...next })}
        />
      ) : taxonomyError ? (
        <p role="alert" className="text-[12px] text-destructive">{t(taxonomyError)}</p>
      ) : null}
      <div className="space-y-1">
        <span className="text-[13px] font-medium">{t("Tags")}</span>
        <TagInput value={fields.tags} onChange={(tags) => setFields({ ...fields, tags })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryClass} onClick={() => void save()}>{t("Save")}</button>
        <button type="button" className={actionClass} onClick={onCancel}>{t("Cancel")}</button>
      </div>
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    </fieldset>
  );
}

/** One listing under review: what the author wrote, the whole content read-only, and the decision. */
export function ReviewDetail({
  entry,
  onDone,
  canClassify = false,
  onClassified,
}: {
  entry: CatalogEntry;
  onDone: () => void;
  /** The classification was saved (the list's "Needs classification" marks change). */
  onClassified?: () => void;
  /** The "In the market" tab: the administrator may correct the classification. */
  canClassify?: boolean;
}) {
  const { t } = useTranslation();
  const { nameOf, classificationOf } = useTaxonomy();
  const [classifying, setClassifying] = useState(false);
  const [item, setItem] = useState<ReviewItem | null>(null);
  const [reason, setReason] = useState("");
  const [deciding, setDeciding] = useState<"reject" | "take-down" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setItem(null);
    setDeciding(null);
    setReason("");
    getReviewItem(entry.kind, entry.id)
      .then((next) => alive && setItem(next))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [entry.kind, entry.id, t]);

  const run = async (work: () => Promise<unknown>, said: string) => {
    setBusy(true);
    setError("");
    try {
      await work();
      notify(said, { tone: "success" });
      onDone();
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setBusy(false);
    }
  };

  if (!item) {
    return error ? <p role="alert" className="p-5 text-[13px] text-destructive">{error}</p> : <div aria-busy="true" className="m-5 h-40 animate-pulse rounded-lg bg-[var(--muted)]" />;
  }
  const trimmed = reason.trim();
  const classification = classificationOf(item);
  const latest = item.events[0];
  return (
    <div data-testid="review-detail">
      <DetailHead
        title={item.title}
        meta={[kindLabel(item.kind, t), authorLabel(item, t), item.submitted_at ? t("Submitted {{date}}", { date: formatDay(item.submitted_at) }) : "", item.learners ? t("{{count}} learners", { count: item.learners }) : ""].filter(Boolean).join(" · ")}
      >
        <span className={`self-center rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS_TONE[item.status] ?? ""}`}>{statusLabel(item.status, t)}</span>
        {item.status === "listed" && <Link href={itemHref(item.kind, item.id)} className="dt-link self-center">{t("Open in the market")}</Link>}
      </DetailHead>
      {(item.status === "rejected" || item.status === "taken_down") && latest?.reason ? (
        <DetailSection title={t("The reason its author read")}><p className="whitespace-pre-line text-[13px] leading-relaxed">{latest.reason}</p></DetailSection>
      ) : null}
      <DetailSection title={t("What its author says about it")}>
        <p className="whitespace-pre-line text-[13px] leading-relaxed">{item.summary || t("No description")}</p>
        <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-[13px]">
          <dt className="text-[var(--muted-foreground)]">{t("Classification")}</dt>
          <dd>{classification || t("Needs classification")}</dd>
          <dt className="text-[var(--muted-foreground)]">{t("Difficulty")}</dt>
          <dd>{item.difficulty ? nameOf(item.difficulty) : "—"}</dd>
          <dt className="text-[var(--muted-foreground)]">{t("Tags")}</dt>
          <dd>{item.tags.length ? item.tags.map((tag) => `#${tag}`).join(" ") : "—"}</dd>
        </dl>
        {canClassify && (classifying ? (
          <div className="mt-3"><ClassificationEditor
            item={item}
            onCancel={() => setClassifying(false)}
            onSaved={(next) => {
              setItem({ ...item, ...next, preview: item.preview, events: item.events });
              setClassifying(false);
              getReviewItem(item.kind, item.id).then(setItem).catch(() => undefined);
              onClassified?.();
            }}
          /></div>
        ) : (
          <button type="button" className={`${actionClass} mt-3`} onClick={() => setClassifying(true)}>{t("Edit classification")}</button>
        ))}
      </DetailSection>
      <DetailSection title={t("What is in it")}>
        <CatalogPreview kind={item.kind} itemId={item.id} preview={item.preview ?? {}} full />
      </DetailSection>
      {item.events.length > 0 && (
        <DetailSection title={t("History")}>
          <ul className="space-y-1.5 text-[13px]">
            {item.events.map((ev, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 text-[var(--muted-foreground)]">{formatDay(ev.at)}</span>
                <span className="min-w-0">{eventLabel(ev.action, t)}{ev.reason ? `: ${ev.reason}` : ""}</span>
              </li>
            ))}
          </ul>
        </DetailSection>
      )}
      <Decision item={item} busy={busy} error={error} deciding={deciding} setDeciding={setDeciding} reason={reason} setReason={setReason} trimmed={trimmed} run={run} />
    </div>
  );
}

/** What can be decided stays in view at the foot of the detail; sending back and taking down need a reason. */
function Decision({ item, busy, error, deciding, setDeciding, reason, setReason, trimmed, run }: {
  item: ReviewItem; busy: boolean; error: string;
  deciding: "reject" | "take-down" | null; setDeciding: (next: "reject" | "take-down" | null) => void;
  reason: string; setReason: (next: string) => void; trimmed: string;
  run: (work: () => Promise<unknown>, said: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const relist = item.status === "unlisted" && item.author_role === "admin" && item.approved_once;
  if (item.status !== "pending" && item.status !== "listed" && item.status !== "unlisted") return null;
  return (
    <fieldset disabled={busy} className="dt-detail-foot">
      {deciding ? (
        <>
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium">
              {deciding === "reject" ? t("Why is it not approved?") : t("Why is it taken out of the market?")}
            </span>
            <textarea autoFocus className={`${inputClass} h-20 py-2`} value={reason} maxLength={REASON_MAX} placeholder={t("Say what has to change")}
              onChange={(e) => setReason(e.target.value)} />
          </label>
          {!trimmed && <p className="text-[12px] text-[var(--muted-foreground)]">{t("A reason is required; the author sees it.")}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryClass} disabled={!trimmed}
              onClick={() => void run(() => (deciding === "reject" ? rejectListing : takeDownListing)(item.kind, item.id, trimmed),
                deciding === "reject" ? t("Sent back; its author reads the reason") : t("Taken down; its author reads the reason"))}>
              {deciding === "reject" ? t("Send it back") : t("Take out of the market")}
            </button>
            <button type="button" className={actionClass} onClick={() => setDeciding(null)}>{t("Cancel")}</button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {item.status === "pending" && (
            <>
              <button type="button" className={primaryClass} onClick={() => void run(() => approveListing(item.kind, item.id), t("Approved; it is in the market now"))}>{t("Approve listing")}</button>
              <button type="button" className={actionClass} onClick={() => setDeciding("reject")}>{t("Send it back")}</button>
            </>
          )}
          {relist && (
            // Polish batch §3: handed to an administrator when its author left; back into the market.
            <button type="button" className={primaryClass} onClick={() => void run(() => relistHandedOver(item.kind, item.id), t("Back in the market"))}>
              {t("Put back in the market")}
            </button>
          )}
          {(item.status === "listed" || item.status === "unlisted") && (
            <button type="button" className={actionClass} onClick={() => setDeciding("take-down")}>{t("Take out of the market")}</button>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    </fieldset>
  );
}

type View = "pending" | "listed" | "returned" | "reports";
const VIEWS: readonly View[] = ["pending", "listed", "returned", "reports"];
const LOADERS = { pending: listReviewQueue, listed: () => listReviewListed(), returned: listReviewReturned };

/** The market review (§5.1): the queue, oldest first, what is in the market, what went back, and the reports (audit fix B §1). */
export default function ReviewDesk() {
  const { t } = useTranslation();
  // ``?tab=reports`` (a report's notification) opens the reports.
  const [address, setAddress] = useAddressState(TAB_KEYS);
  const view = VIEWS.find((item) => item === address.tab) ?? "pending";
  const [refresh, setRefresh] = useState(0);
  const changed = () => setRefresh((value) => value + 1);
  const head = (
    <>
      <AdminNav refresh={refresh} />
      <SegmentedTabs
        className="mb-4"
        items={[
          { key: "pending", label: t("Waiting for review") },
          { key: "listed", label: t("In the market") },
          { key: "returned", label: t("Sent back") },
          { key: "reports", label: t("Reported content") },
        ]}
        value={view}
        onChange={(key) => setAddress({ tab: key === "pending" ? "" : key, q: "", kind: "", todo: "" })}
      />
    </>
  );
  return view === "reports"
    ? <FlagQueue header={head} onChanged={changed} />
    : <ReviewList key={view} view={view} header={head} refresh={refresh} onChanged={changed} />;
}

const TAB_KEYS = ["tab", "q", "kind", "todo"] as const;
const keyOf = (row: CatalogEntry) => `${row.kind}:${row.id}`;

function ReviewList({ view, header, refresh, onChanged }: { view: Exclude<View, "reports">; header: ReactNode; refresh: number; onChanged: () => void }) {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState<CatalogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    LOADERS[view]().then(
      (next) => alive && (setRows(next), setError(null)),
      (reason) => alive && setError(catalogError(reason, t)),
    );
    return () => {
      alive = false;
    };
  }, [refresh, t, view]);

  const columns = useMemo<Column<CatalogEntry>[]>(() => [
    { key: "title", header: t("Content"), sort: (row) => row.title, cell: (row) => <NameCell title={row.title} detail={view === "returned" ? row.reason || row.summary : row.summary} /> },
    { key: "author", header: t("Author"), hideBelow: "lg", phone: "second", sort: (row) => authorLabel(row, t), cell: (row) => authorLabel(row, t) },
    { key: "kind", header: t("Kind"), hideBelow: "xl", sort: (row) => row.kind, cell: (row) => <span className="whitespace-nowrap rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">{kindLabel(row.kind, t)}</span> },
    ...(view === "listed" ? [{ key: "learners", header: t("Learners"), align: "right" as const, hideBelow: "xl" as const, sort: (row: CatalogEntry) => row.learners ?? 0, cell: (row: CatalogEntry) => row.learners ?? 0 }] : []),
    {
      key: "at", header: view === "pending" ? t("Submitted") : view === "listed" ? t("Listed") : t("Decided"), hideBelow: "lg", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]",
      sort: (row) => dateOf(row, view), cell: (row) => (dateOf(row, view) ? formatRelativeTime(dateOf(row, view)!, i18n.language) : "—"),
    },
    {
      key: "state", header: t("Status"), align: "right", phone: "end", sort: (row) => row.status,
      cell: (row) => row.needs_classification && view === "listed"
        ? <span className="whitespace-nowrap rounded-full bg-warning-surface px-2 py-0.5 text-[12px] font-medium text-warning-foreground" data-testid="needs-classification">{t("Needs classification")}</span>
        : <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${STATUS_TONE[row.status] ?? ""}`}>{view === "pending" ? (row.approved_once ? t("Changed") : t("New submission")) : statusLabel(row.status, t)}</span>,
    },
  ], [i18n.language, t, view]);

  const filters = useMemo<ListFilter<CatalogEntry>[]>(() => {
    const kinds = [...new Set((rows ?? []).map((row) => row.kind))];
    return [
      { key: "kind", label: t("Kind"), any: t("All kinds"), options: kinds.length > 1 ? kinds.map((kind) => ({ value: kind, label: kindLabel(kind, t) })) : [], test: (row, value) => row.kind === value },
      // Traceability #9: listings in the market still missing a classification (e.g. migrated).
      { key: "todo", label: t("Classification"), any: t("Classified or not"), options: view === "listed" && rows?.some((row) => row.needs_classification) ? [{ value: "1", label: t("Only those needing classification") }] : [], test: (row) => Boolean(row.needs_classification) },
    ];
  }, [rows, t, view]);

  const EMPTY: Record<typeof view, { title: string; description: string }> = {
    pending: { title: t("Nothing waits for review"), description: t("You are told when an author submits something new or changed.") },
    listed: { title: t("Nothing is in the market yet"), description: t("What you approve appears here.") },
    returned: { title: t("Nothing was sent back"), description: t("What you do not approve or take down appears here, with the reason its author read.") },
  };
  return (
    <ListPage
      header={header}
      label={t("Listings")}
      storageKey={`review-${view}`}
      rowTestId="review-row"
      loading={rows === null && !error}
      error={error}
      onRetry={onChanged}
      rows={rows ?? []}
      rowKey={keyOf}
      columns={columns}
      filters={filters}
      search={{ placeholder: t("Search a title or an author"), text: (row) => [row.title, row.author, row.summary] }}
      note={t("Review what goes into the market; nobody is told how to study.")}
      detail={(row) => <ReviewDetail entry={row} canClassify={view === "listed"} onClassified={onChanged} onDone={onChanged} />}
      empty={{ icon: <CheckCheck size={20} strokeWidth={1.8} aria-hidden="true" />, ...EMPTY[view] }}
    />
  );
}

const dateOf = (row: CatalogEntry, view: View) => (view === "pending" ? row.submitted_at : view === "listed" ? row.listed_at : row.updated_at) ?? null;
