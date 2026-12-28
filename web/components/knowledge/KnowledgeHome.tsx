"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Database, ExternalLink, Loader2, Plus, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { SEGMENT_TRACK_CLASS, pageActionClass, segmentTabClass } from "@/components/layout/FeaturePage";
import type { RagProviderSummary } from "@/features/knowledge/model/types";
import { knowledgeEngineGroup } from "@/lib/knowledge-engine-group";
import {
  isMarginNoteKb,
  kbDocCount,
  kbEmbeddingUnavailable,
  kbHasLiveProgress,
  kbNeedsReindex,
  kbProvider,
  knowledgeBaseRef,
  providerConnectionStatus,
  resolveKbStatus,
  resolveKnowledgeIndexFailure,
  resolveProgressPercent,
  type KnowledgeBase,
  type ProviderConnectionStatus,
} from "@/lib/knowledge-helpers";
import { provenanceGroupTitle } from "@/lib/provenance";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { useRemainingMinutes } from "./kbEta";
import KbSourceTags, { kbProvenance } from "./KbSourceTags";
import KnowledgeEngineIcon, { knowledgeSourceIconId } from "./KnowledgeEngineIcon";

export type KnowledgeHomeSection = "knowledge-bases" | "knowledge-engines";
type SourceId = "obsidian" | "marginnote4" | "kiwix";

interface KnowledgeHomeProps {
  loading?: boolean;
  kbs: KnowledgeBase[];
  providers: RagProviderSummary[];
  onOpenKb: (name: string) => void;
  onOpenEngine?: (id: string) => void;
  onOpenSource?: (id: SourceId) => void;
  onCreate?: () => void;
  /** Re-runs a failed index from the stored documents (the detail page's retry). */
  onRetry?: (name: string) => Promise<void>;
  /** Offer the remote sources only administrators may connect (Kiwix). */
  canConnectRemote?: boolean;
  activeSection: KnowledgeHomeSection;
  onSectionChange: (section: KnowledgeHomeSection) => void;
}

const TAG = "inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-tag px-2 text-[12px] font-medium";

function EngineStatusBadge({ status }: { status: ProviderConnectionStatus }) {
  const { t } = useTranslation();
  if (status === "ready") {
    return (
      <span className={`${TAG} bg-[var(--success-surface)] text-[var(--success-foreground)]`}>
        <Check className="h-3 w-3" />
        {t("Ready")}
      </span>
    );
  }
  if (status === "needs_key") {
    return (
      <span className={`${TAG} bg-[var(--warning-surface)] text-[var(--warning-foreground)]`}>
        {t("Needs key")}
      </span>
    );
  }
  if (status === "needs_setup") {
    return (
      <span className={`${TAG} bg-[var(--inset)] text-[var(--ink-tag)]`}>
        {t("Needs setup")}
      </span>
    );
  }
  return (
    <span className={`${TAG} bg-[var(--secondary)] text-[var(--muted-foreground)]`}>
      {t("Not installed")}
    </span>
  );
}

/** Index state as a tag (2026-12): indexed green, indexing amber, failed red. */
function KbStatusTag({ kb }: { kb: KnowledgeBase }) {
  const { t } = useTranslation();
  const status = resolveKbStatus(kb);
  if (kbHasLiveProgress(kb)) {
    const percent = resolveProgressPercent(kb.progress);
    return (
      <span className={`${TAG} bg-[var(--warning-surface)] text-[var(--warning-foreground)]`}>
        <Loader2 className="h-3 w-3 animate-spin" />
        {t("Indexing now")}
        {percent > 0 ? ` ${percent}%` : ""}
      </span>
    );
  }
  if (status === "error")
    return (
      <span className={`${TAG} bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-[var(--destructive)]`}>
        <AlertTriangle className="h-3 w-3" />
        {t("Failed")}
      </span>
    );
  if (kbNeedsReindex(kb) || kbEmbeddingUnavailable(kb))
    return (
      <span className={`${TAG} bg-[var(--warning-surface)] text-[var(--warning-foreground)]`}>
        <AlertTriangle className="h-3 w-3" />
        {kbNeedsReindex(kb) ? t("Needs reindex") : t("Check embedding model")}
      </span>
    );
  if (status === "ready")
    return (
      <span className={`${TAG} bg-[var(--success-surface)] text-[var(--success-foreground)]`}>
        <Check className="h-3 w-3" />
        {t("Indexed")}
      </span>
    );
  return (
    <span className={`${TAG} bg-[var(--secondary)] text-[var(--muted-foreground)]`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

/** One way to index or reach material: an engine, or an outside library read live. */
interface EngineRow {
  key: string;
  id: string;
  name: string;
  description: string;
  where: "local" | "server" | "cloud" | "external";
  count: number;
  provider?: RagProviderSummary;
}

const WHERE: Record<EngineRow["where"], { label: string; detail: string }> = {
  local: { label: "Local engines", detail: "Indexes and retrieves on this device." },
  server: { label: "Server engines", detail: "Connects to a retrieval server you operate." },
  cloud: { label: "Cloud services", detail: "Managed providers connected with account credentials." },
  external: { label: "External knowledge sources", detail: "Connect live libraries and note apps without rebuilding an index." },
};

/**
 * Knowledge bases (docs/design/prototype/library.html, 「知识库」): one table with
 * how ready each is and where it comes from, the chosen one beside it; and, in
 * its own view, the engines behind them and the outside libraries one can connect.
 */
export default function KnowledgeHome({
  loading = false,
  kbs,
  providers,
  onOpenKb,
  onOpenEngine,
  onOpenSource,
  onCreate,
  onRetry,
  canConnectRemote = true,
  activeSection,
  onSectionChange,
}: KnowledgeHomeProps) {
  const { t, i18n } = useTranslation();
  const engines = useMemo<EngineRow[]>(() => {
    const count = (test: (kb: KnowledgeBase) => boolean) => kbs.filter(test).length;
    return [
      ...providers.map((provider) => ({
        key: `engine:${provider.id}`, id: provider.id, name: provider.name, description: provider.description, provider,
        where: knowledgeEngineGroup(provider), count: count((kb) => kbProvider(kb) === provider.id),
      })),
      ...(onOpenSource ? [
        { key: "source:marginnote4", id: "marginnote4", name: t("MarginNote 4") as string, where: "external" as const, count: count((kb) => kb.metadata?.type === "marginnote4"), description: t("Notes, excerpts and cards pushed in by the MarginNote 4 add-on.") as string },
        ...(canConnectRemote ? [{ key: "source:kiwix", id: "kiwix", name: t("Kiwix / ZIM") as string, where: "external" as const, count: count((kb) => kb.metadata?.type === "kiwix"), description: t("Search an existing ZIM archive through kiwix-serve. Articles stay on the server.") as string }] : []),
      ] : []),
    ].sort((a, b) => Object.keys(WHERE).indexOf(a.where) - Object.keys(WHERE).indexOf(b.where));
  }, [canConnectRemote, kbs, onOpenSource, providers, t]);
  const engineName = (kb: KnowledgeBase) => providers.find((provider) => provider.id === kbProvider(kb))?.name ?? kbProvider(kb).replace(/^./, (first) => first.toUpperCase());

  const views = (
    <div role="tablist" aria-label={t("Knowledge Bases") as string} className={`${SEGMENT_TRACK_CLASS} mb-3`}>
      {([["knowledge-bases", t("Knowledge bases"), kbs.length], ["knowledge-engines", t("Engines and outside sources"), engines.length]] as const).map(([key, label, count]) => (
        <button key={key} id={`${key}-tab`} type="button" role="tab" aria-selected={activeSection === key} onClick={() => onSectionChange(key)} className={`inline-flex items-center gap-1.5 ${segmentTabClass(activeSection === key)}`}>
          {label}<span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">{loading ? "—" : count}</span>
        </button>
      ))}
    </div>
  );
  const create = onCreate ? (
    <button type="button" onClick={onCreate} className={pageActionClass()}><Plus size={16} strokeWidth={1.8} aria-hidden="true" />{t("New knowledge base")}</button>
  ) : null;
  const shared = { title: t("Knowledge Bases"), action: create, top: views, loading };

  const kinds = useMemo(() => {
    const groups = new Map<string, string>();
    for (const kb of kbs) groups.set(kb.connector ? "connector" : kbProvenance(kb).kind, (kb.connector ? t("My connectors") : provenanceGroupTitle(kbProvenance(kb).kind, t)) as string);
    return groups;
  }, [kbs, t]);
  const kbFilters = useMemo<ListFilter<KnowledgeBase>[]>(() => [
    { key: "source", label: t("Source"), any: t("All sources"), options: kinds.size > 1 ? [...kinds].map(([value, label]) => ({ value, label })) : [], test: (kb, value) => (kb.connector ? "connector" : kbProvenance(kb).kind) === value },
  ], [kinds, t]);
  const updatedAt = (kb: KnowledgeBase) => {
    const time = Date.parse(kb.metadata?.last_updated ?? "");
    return Number.isNaN(time) ? null : time;
  };
  const day = (time: number | null) => (time ? new Date(time).toLocaleDateString(i18n.language || undefined, { month: "short", day: "numeric" }) : "—");

  if (activeSection === "knowledge-engines") {
    const columns: Column<EngineRow>[] = [
      { key: "name", header: t("Name"), sort: (row) => row.name, cell: (row) => <NameCell icon={<KnowledgeEngineIcon engine={row.id} size={26} />} title={row.name} detail={row.description} /> },
      { key: "state", header: t("Status"), phone: "end", cell: (row) => (row.provider ? <EngineStatusBadge status={providerConnectionStatus(row.provider)} /> : row.count
        ? <span className={`${TAG} bg-[var(--success-surface)] text-[var(--success-foreground)]`}><Check className="h-3 w-3" />{t("{{count}} connected", { count: row.count })}</span>
        : <span className={`${TAG} bg-[var(--secondary)] text-[var(--muted-foreground)]`}>{t("Not connected")}</span>) },
      { key: "count", header: t("Knowledge bases"), align: "right", hideBelow: "lg", sort: (row) => row.count, cell: (row) => row.count || "—" },
    ];
    return (
      <ListPage<EngineRow>
        {...shared}
        label={t("Engines and outside sources")}
        storageKey="kb-engines"
        rowTestId="engine-row"
        rows={engines}
        rowKey={(row) => row.key}
        columns={columns}
        group={{ of: (row) => row.where, header: (where) => t(WHERE[where as EngineRow["where"]].label) }}
        onOpen={(row) => (row.provider ? onOpenEngine?.(row.id) : onOpenSource?.(row.id as SourceId))}
        detail={(row) => (
          <>
            <DetailHead title={row.name} meta={t(WHERE[row.where].detail)}>
              {row.provider
                ? onOpenEngine ? <Button variant="primary" onClick={() => onOpenEngine(row.id)}>{t("Set it up")}</Button> : null
                : <Button variant="primary" onClick={() => onOpenSource?.(row.id as SourceId)}>{t(row.id === "kiwix" ? "Connect archive" : "Connect library")}</Button>}
            </DetailHead>
            <DetailSection title={t("What it does")}><p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">{row.description}</p></DetailSection>
            {row.provider?.modes?.length ? (
              <DetailSection title={t("Ways to search")}>
                <p className="flex flex-wrap gap-1.5">{row.provider.modes.map((mode) => <span key={mode} className={`${TAG} bg-[var(--muted)] font-mono ${mode === row.provider?.default_mode ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>{mode}</span>)}</p>
              </DetailSection>
            ) : null}
          </>
        )}
        empty={{ title: t("No engines are available") }}
      />
    );
  }

  const kbColumns: Column<KnowledgeBase>[] = [
    {
      key: "name", header: t("Name"), sort: (kb) => kb.name,
      cell: (kb) => <NameCell icon={<KnowledgeEngineIcon engine={knowledgeSourceIconId({ provider: kbProvider(kb), type: kb.metadata?.type })} size={28} />} title={kb.name} detail={[engineName(kb), kb.is_default ? t("Default") : ""].filter(Boolean).join(" · ")} />,
    },
    { key: "state", header: t("Status"), phone: "end", sort: (kb) => resolveKbStatus(kb), cell: (kb) => <KbStatusTag kb={kb} /> },
    { key: "docs", header: t("Materials"), align: "right", hideBelow: "lg", sort: (kb) => kbDocCount(kb), cell: (kb) => kbDocCount(kb) ?? "—" },
    { key: "source", header: t("Source"), hideBelow: "xl", cell: (kb) => <span className="text-[13px] text-[var(--ink-secondary)]">{kinds.get(kb.connector ? "connector" : kbProvenance(kb).kind)}</span> },
    { key: "updated", header: t("Updated"), align: "right", phone: "second", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: updatedAt, cell: (kb) => day(updatedAt(kb)) },
  ];
  return (
    <ListPage<KnowledgeBase>
      {...shared}
      label={t("Knowledge bases")}
      storageKey="knowledge-bases"
      rowTestId="kb-row"
      rows={kbs}
      rowKey={(kb) => knowledgeBaseRef(kb)}
      columns={kbColumns}
      filters={kbFilters}
      search={{ placeholder: t("Search knowledge bases…"), text: (kb) => [kb.name, engineName(kb)] }}
      onOpen={(kb) => onOpenKb(knowledgeBaseRef(kb))}
      detail={(kb) => <KbSummary kb={kb} engine={engineName(kb)} updated={day(updatedAt(kb))} onOpen={() => onOpenKb(knowledgeBaseRef(kb))} onRetry={onRetry} />}
      note={t("Put material in a knowledge base and the tutor looks things up in it, with page numbers.")}
      empty={{
        icon: <Database size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t("No knowledge bases yet"),
        description: t("Create one to upload documents and retrieve grounded context in chat."),
        action: create ?? undefined,
      }}
    />
  );
}

function KbSummary({ kb, engine, updated, onOpen, onRetry }: { kb: KnowledgeBase; engine: string; updated: string; onOpen: () => void; onRetry?: (name: string) => Promise<void> }) {
  const { t } = useTranslation();
  const [retrying, setRetrying] = useState(false);
  const live = kbHasLiveProgress(kb);
  const percent = live ? resolveProgressPercent(kb.progress) : 0;
  const minutesLeft = useRemainingMinutes(kb.progress, live);
  const failure = resolveKnowledgeIndexFailure(kb);
  const broken = !live && resolveKbStatus(kb) === "error";
  // The same guard as the detail page's retry; LightRAG reviews a rebuild there.
  const canRetry = broken && Boolean(onRetry) && !kb.read_only && !isMarginNoteKb(kb) && kb.metadata?.type !== "kiwix" && kbProvider(kb) !== "lightrag";
  const docs = kbDocCount(kb);
  return (
    <div data-testid="kb-summary">
      <DetailHead title={kb.name} meta={engine}>
        <Button variant="primary" className="flex-1" onClick={onOpen}>{t("Open")}</Button>
        {canRetry ? (
          <Button variant="secondary" disabled={retrying} onClick={async () => {
            setRetrying(true);
            try {
              await onRetry?.(knowledgeBaseRef(kb));
            } finally {
              setRetrying(false);
            }
          }}>
            {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}{retrying ? t("Retrying…") : t("Retry")}
          </Button>
        ) : null}
      </DetailHead>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-soft)] px-5 py-3"><KbStatusTag kb={kb} /><KbSourceTags kb={kb} /></div>
      {live ? (
        <DetailSection title={t("Indexing now")} note={`${percent}%`}>
          <div role="progressbar" aria-label={t("Indexing now")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
            <span className="dt-job-bar block h-full rounded-full bg-[var(--brand)]" style={{ width: `${Math.max(4, percent)}%` }} />
          </div>
          {minutesLeft !== null ? <p data-testid="kb-eta" className="mt-2 text-[13px] text-[var(--muted-foreground)]">{t("About {{count}} min left", { count: minutesLeft })}</p> : null}
        </DetailSection>
      ) : broken ? (
        <p className="border-b border-[var(--border-soft)] px-5 py-3 text-[13px] text-[var(--destructive)]">{t(failure?.message || "Failed")}</p>
      ) : null}
      <DetailSection title={t("Details")}>
        <dl className="space-y-1.5 text-[13px]">
          {([[t("Materials"), docs === null ? "—" : docs], [t("Engine"), engine], [t("Updated"), updated]] as const).map(([name, value]) => (
            <div key={String(name)} className="flex justify-between gap-3"><dt className="text-[var(--muted-foreground)]">{name}</dt><dd className="font-medium">{value}</dd></div>
          ))}
        </dl>
      </DetailSection>
      {kb.metadata?.type === "obsidian" || kb.connector ? (
        <p className="flex items-center gap-1.5 px-5 py-3 text-[12px] text-[var(--muted-foreground)]"><ExternalLink size={12} aria-hidden="true" />{t("Read live from its own app; nothing is copied here.")}</p>
      ) : null}
    </div>
  );
}
