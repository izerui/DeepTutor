"use client";

import { FeaturePage, PageHeader, PAGE_SECTION_TITLE_CLASS, pageActionClass, pageGridClass, SEGMENT_TRACK_CLASS, segmentTabClass } from '@/components/layout/FeaturePage'
import { groupKnowledgeBases, knowledgeBaseRef } from "@/lib/knowledge-helpers";
import { groupByProvenance, provenanceGroupTitle } from "@/lib/provenance";
import KbSourceTags, { kbProvenance } from "./KbSourceTags";
import { useRemainingMinutes } from "./kbEta";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronRight,
  Cloud,
  Cpu,
  Database,
  HardDrive,
  Library,
  Plus,
  Search,
  Server,
  Globe,
  Lock,
  Plug,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  kbDocCount,
  kbEmbeddingUnavailable,
  kbHasLiveProgress,
  kbNeedsReindex,
  kbProvider,
  isMarginNoteKb,
  providerConnectionStatus,
  resolveKbStatus,
  resolveKnowledgeIndexFailure,
  resolveProgressPercent,
  type ProviderConnectionStatus,
  type KnowledgeBase,
} from "@/lib/knowledge-helpers";
import type { RagProviderSummary } from "@/features/knowledge/model/types";
import { knowledgeEngineGroup } from "@/lib/knowledge-engine-group";
import KnowledgeEngineIcon, {
  knowledgeSourceIconId,
} from "./KnowledgeEngineIcon";

export type KnowledgeHomeSection = "knowledge-bases" | "knowledge-engines";

interface KnowledgeHomeProps {
  kbs: KnowledgeBase[];
  providers: RagProviderSummary[];
  onOpenKb: (name: string) => void;
  onOpenEngine?: (id: string) => void;
  onOpenSource?: (id: "obsidian" | "marginnote4" | "kiwix") => void;
  onCreate?: () => void;
  /** Re-runs a failed index from the stored documents (the detail page's retry). */
  onRetry?: (name: string) => Promise<void>;
  /** Offer the remote sources only administrators may connect (Kiwix). */
  canConnectRemote?: boolean;
  activeSection: KnowledgeHomeSection;
  onSectionChange: (section: KnowledgeHomeSection) => void;
}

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

const TAG = "inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-tag px-2 text-[12px] font-medium";
const CARD = "rounded-3xl border border-[var(--border)] bg-[var(--card)] transition-colors hover:border-[var(--ring)]";

export default function KnowledgeHome({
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
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const providerName = (id: string) =>
    providers.find((p) => p.id === id)?.name ??
    id.charAt(0).toUpperCase() + id.slice(1);

  const kbCountByProvider = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const kb of kbs)
      counts[kbProvider(kb)] = (counts[kbProvider(kb)] ?? 0) + 1;
    return counts;
  }, [kbs]);

  const filteredKbs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return kbs;
    return kbs.filter((kb) => kb.name.toLowerCase().includes(q));
  }, [kbs, query]);
  const groups = groupKnowledgeBases(filteredKbs);

  const groupedProviders = useMemo(
    () => ({
      local: providers.filter(
        (provider) => knowledgeEngineGroup(provider) === "local",
      ),
      server: providers.filter(
        (provider) => knowledgeEngineGroup(provider) === "server",
      ),
      cloud: providers.filter(
        (provider) => knowledgeEngineGroup(provider) === "cloud",
      ),
    }),
    [providers],
  );

  const externalSources = useMemo(
    () => [
      {
        id: "marginnote4" as const,
        name: t("MarginNote 4"),
        description: t(
          "Notes, excerpts and cards pushed in by the MarginNote 4 add-on.",
        ),
        action: t("Connect library"),
        count: kbs.filter((kb) => kb.metadata?.type === "marginnote4").length,
      },
      {
        id: "kiwix" as const,
        name: t("Kiwix / ZIM"),
        description: t("Search an existing ZIM archive through kiwix-serve. Articles stay on the server."),
        action: t("Connect archive"),
        count: kbs.filter((kb) => kb.metadata?.type === "kiwix").length,
      },
    ].filter((source) => canConnectRemote || source.id !== "kiwix"),
    [kbs, t, canConnectRemote],
  );

  const renderProvider = (provider: RagProviderSummary) => {
    const status = providerConnectionStatus(provider);
    const count = kbCountByProvider[provider.id] ?? 0;
    return (
      <button
        key={provider.id}
        type="button"
        disabled={!onOpenEngine}
        onClick={() => onOpenEngine?.(provider.id)}
        className={`group flex min-w-0 flex-col gap-2 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${CARD}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <KnowledgeEngineIcon engine={provider.id} size={24} />
            <span className="truncate text-[15px] font-semibold text-[var(--foreground)]">
              {provider.name}
            </span>
          </div>
          <EngineStatusBadge status={status} />
        </div>
        <p className="line-clamp-2 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {provider.description}
        </p>
        <div className="mt-auto flex items-center gap-2 pt-1 text-[12px] text-[var(--muted-foreground)]">
          {provider.modes &&
            provider.modes.length > 0 &&
            provider.default_mode && (
              <span className="rounded-full border border-[var(--border)] px-1.5 py-0.5 font-mono">
                {provider.default_mode}
              </span>
            )}
          {count > 0 && <span>{t("{{count}} KB", { count })}</span>}
          <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
        </div>
      </button>
    );
  };

  // Prototype kb.html `.kb-src`: an icon tile, the name with its status beside
  // it, one line of description, and the action as a small button on the
  // right. The whole card stays one button, so the action is drawn, not nested.
  const renderExternalSource = (source: (typeof externalSources)[number]) => (
    <button
      key={source.id}
      type="button"
      data-testid="external-source"
      onClick={() => onOpenSource?.(source.id)}
      className={`flex min-w-0 flex-wrap items-center gap-3.5 px-[18px] py-4 text-left sm:flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${CARD}`}
    >
      <span
        data-source-part="icon"
        className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-lg bg-[var(--inset)] text-[var(--foreground)]"
      >
        <KnowledgeEngineIcon engine={source.id} size={22} />
      </span>
      <span className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-auto">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span data-source-part="name" className="truncate text-[15px] font-semibold text-[var(--foreground)]">
            {source.name}
          </span>
          {source.count > 0 ? (
            <span data-source-part="status" className={`${TAG} bg-[var(--success-surface)] text-[var(--success-foreground)]`}>
              <Check className="h-3 w-3" />
              {t("{{count}} connected", { count: source.count })}
            </span>
          ) : (
            <span data-source-part="status" className={`${TAG} bg-[var(--secondary)] text-[var(--muted-foreground)]`}>
              {t("Not connected")}
            </span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 block text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {source.description}
        </span>
      </span>
      <span
        data-source-part="action"
        className={`ml-14 inline-flex h-8 shrink-0 items-center rounded-sm px-3 text-[13px] font-medium sm:ml-0 ${
          source.count > 0
            ? "border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]"
            : "bg-[var(--primary)] text-[var(--primary-foreground)]"
        }`}
      >
        {source.action}
      </span>
    </button>
  );

  return (
    <FeaturePage>
        <PageHeader
          title={t("Knowledge Center")}
          description={t("Manage your knowledge bases and retrieval engines.")}
          action={onCreate ?
          <button
            type="button"
            onClick={onCreate}
            className={pageActionClass()}
          >
            <Plus size={14} />
            {t("New knowledge base")}
          </button>
          : undefined}
        />

        <div
          role="tablist"
          aria-label={t("Knowledge Center")}
          className={`mt-6 ${SEGMENT_TRACK_CLASS}`}
        >
          {[
            {
              id: "knowledge-bases" as const,
              label: t("Knowledge bases"),
              count: kbs.length,
              icon: Database,
            },
            {
              id: "knowledge-engines" as const,
              label: t("Knowledge engines"),
              count: providers.length + (onOpenSource ? externalSources.length : 0),
              icon: Cpu,
            },
          ].map((item) => {
            const active = activeSection === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`${item.id}-tab`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${item.id}-panel`}
                onClick={() => onSectionChange(item.id)}
                className={`min-w-0 ${segmentTabClass(active)}`}
              >
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  <span className="truncate">{item.label}</span>
                  <span className="rounded-full bg-[var(--background)] px-1.5 py-0.5 text-[12px] font-normal text-[var(--muted-foreground)]">
                    {item.count}
                  </span>
                </span>

              </button>
            );
          })}
        </div>

        {activeSection === "knowledge-bases" ? (
          <section
            id="knowledge-bases-panel"
            role="tabpanel"
            aria-labelledby="knowledge-bases-tab"
            className="mt-6 pb-2"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="sr-only">
                {t("Knowledge bases")}
              </h2>
              {kbs.length > 6 && (
                <div className="relative ml-auto w-64 max-w-full">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)]"
                    aria-hidden
                  />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("Search knowledge bases…")}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--card)] py-2 pl-8 pr-3 text-[14px] text-[var(--foreground)] outline-none transition-colors placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)]"
                  />
                </div>
              )}
            </div>

            {kbs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--ring)_60%,transparent)] bg-[var(--card)] px-4 py-12 text-center">
                <Database className="mx-auto mb-2 h-6 w-6 text-[var(--muted-foreground)]" />
                <div className="font-serif text-[18px] font-bold text-[var(--foreground)]">
                  {t("No knowledge bases yet")}
                </div>
                <p className="mx-auto mt-1 max-w-sm text-[14px] leading-relaxed text-[var(--muted-foreground)]">
                  {t(
                    "Create one to upload documents and retrieve grounded context in chat.",
                  )}
                </p>
                {onCreate && <button
                  type="button"
                  onClick={onCreate}
                  className={`mt-4 ${pageActionClass()}`}
                >
                  <Plus size={14} />
                  {t("New knowledge base")}
                </button>}
              </div>
            ) : filteredKbs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-[14px] text-[var(--muted-foreground)]">
                {t("No matches")}
              </div>
            ) : (
              <div className="space-y-6">
                {([
                  // Spec 2026-11-02 §3.1: one grouping by where each comes from.
                  ...groupByProvenance(
                    filteredKbs.filter((kb) => !kb.connector),
                    kbProvenance,
                  ).map((group) => [
                    provenanceGroupTitle(group.kind, t),
                    group.kind === "own" ? Lock : Globe,
                    group.items,
                  ] as const),
                  [t("My connectors"), Plug, groups.connectors] as const,
                ]).filter(([, , items]) => items.length > 0).map(([title, Icon, items], index) => (
                <section key={title} className="space-y-3">
                  <h3 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--foreground)]">
                    <Icon className="h-4 w-4 text-[var(--muted-foreground)]" />{title}<span className="text-[13px] font-normal text-[var(--muted-foreground)]">{items.length}</span>
                  </h3>
                  <div className={pageGridClass(3)}>
                {items.map((kb) => (
                  <KnowledgeBaseCard
                    key={knowledgeBaseRef(kb)}
                    kb={kb}
                    providerName={providerName(kbProvider(kb))}
                    onOpen={() => onOpenKb(knowledgeBaseRef(kb))}
                    onRetry={onRetry}
                  />
                ))}
                {index === 0 && onCreate && !query.trim() && (
                  <button
                    type="button"
                    onClick={onCreate}
                    className="flex min-h-[150px] flex-col items-center justify-center gap-1.5 rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--ring)_60%,transparent)] px-4 py-6 text-center transition-colors hover:bg-[var(--card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    <Plus className="h-5 w-5 text-[var(--muted-foreground)]" />
                    <span className="text-[14px] font-semibold text-[var(--foreground)]">{t("New knowledge base")}</span>
                    <span className="text-[13px] text-[var(--muted-foreground)]">{t("Create one to upload documents and retrieve grounded context in chat.")}</span>
                  </button>
                )}
                  </div>
                </section>
                ))}
              </div>
            )}

            {/* The same external sources as the engines tab (2026-12 layout):
                a learner looking for their libraries finds them here too. */}
            {onOpenSource && externalSources.length > 0 && (
              <section
                aria-labelledby="kb-external-sources-title"
                className="mt-10"
              >
                <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2
                    id="kb-external-sources-title"
                    className={PAGE_SECTION_TITLE_CLASS}
                  >
                    {t("External knowledge sources")}
                  </h2>
                  <p className="text-[13px] text-[var(--muted-foreground)]">
                    {t(
                      "Connect live libraries and note apps without rebuilding an index.",
                    )}
                  </p>
                </div>
                <div className={pageGridClass(2)}>
                  {externalSources.map(renderExternalSource)}
                </div>
              </section>
            )}
          </section>
        ) : (
          <div
            id="knowledge-engines-panel"
            role="tabpanel"
            aria-labelledby="knowledge-engines-tab"
            className="mt-6 space-y-8 pb-2"
          >
            <section>
              <div className="mb-3 flex items-start gap-2">
                <HardDrive className="mt-1.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <div>
                  <h2 className={PAGE_SECTION_TITLE_CLASS}>
                    {t("Local engines")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
                    {t("Indexes and retrieves on this device.")}
                  </p>
                </div>
              </div>
              <div className={pageGridClass(2)}>
                {groupedProviders.local.map(renderProvider)}
              </div>
            </section>

            <section>
              <div className="mb-3 flex items-start gap-2">
                <Server className="mt-1.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <div>
                  <h2 className={PAGE_SECTION_TITLE_CLASS}>
                    {t("Server engines")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
                    {t("Connects to a retrieval server you operate.")}
                  </p>
                </div>
              </div>
              <div className={pageGridClass(2)}>
                {groupedProviders.server.map(renderProvider)}
              </div>
            </section>

            <section>
              <div className="mb-3 flex items-start gap-2">
                <Cloud className="mt-1.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <div>
                  <h2 className={PAGE_SECTION_TITLE_CLASS}>
                    {t("Cloud services")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
                    {t("Managed providers connected with account credentials.")}
                  </p>
                </div>
              </div>
              <div className={pageGridClass(2)}>
                {groupedProviders.cloud.map(renderProvider)}
              </div>
            </section>

            {onOpenSource && <section>
              <div className="mb-3 flex items-start gap-2">
                <Library className="mt-1.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <div>
                  <h2 className={PAGE_SECTION_TITLE_CLASS}>
                    {t("External knowledge sources")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
                    {t(
                      "Connect live libraries and note apps without rebuilding an index.",
                    )}
                  </p>
                </div>
              </div>
              <div className={pageGridClass(2)}>
                {externalSources.map(renderExternalSource)}
              </div>
            </section>}
          </div>
        )}
    </FeaturePage>
  );
}

/** One knowledge base (2026-12): white card, serif name, tags, and a footer
 * with the last update, live progress, or the failure and its retry. */
function KnowledgeBaseCard({
  kb,
  providerName,
  onOpen,
  onRetry,
}: {
  kb: KnowledgeBase;
  providerName: string;
  onOpen: () => void;
  onRetry?: (name: string) => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const [retrying, setRetrying] = useState(false);
  const docs = kbDocCount(kb);
  const status = resolveKbStatus(kb);
  const live = kbHasLiveProgress(kb);
  const percent = live ? resolveProgressPercent(kb.progress) : 0;
  const minutesLeft = useRemainingMinutes(kb.progress, live);
  const failure = resolveKnowledgeIndexFailure(kb);
  // The same guard as the detail page's retry; LightRAG reviews a rebuild there.
  const canRetry =
    Boolean(onRetry) &&
    status === "error" &&
    !kb.read_only &&
    !isMarginNoteKb(kb) &&
    kb.metadata?.type !== "kiwix" &&
    kbProvider(kb) !== "lightrag";
  const updated = kb.metadata?.last_updated;
  const updatedDate = updated && !Number.isNaN(Date.parse(updated))
    ? new Date(updated).toLocaleDateString(i18n.language || undefined, { month: "short", day: "numeric" })
    : null;
  return (
    <div className={`group flex min-w-0 flex-col overflow-hidden ${CARD}`}>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 flex-col gap-3 p-[18px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
      >
        <div className="flex min-w-0 items-start gap-3">
          <KnowledgeEngineIcon
            engine={knowledgeSourceIconId({ provider: kbProvider(kb), type: kb.metadata?.type })}
            size={40}
          />
          <div className="min-w-0 flex-1">
            <div className="truncate font-serif text-[18px] font-bold leading-snug text-[var(--foreground)]">
              {kb.name}
            </div>
            <div className="mt-0.5 truncate text-[13px] text-[var(--muted-foreground)]">
              {providerName}
              {docs !== null && ` · ${docs} ${t("docs")}`}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <KbStatusTag kb={kb} />
          <KbSourceTags kb={kb} />
        </div>
      </button>
      <div className="flex min-h-[50px] items-center gap-3 border-t border-[var(--border)] px-[18px] py-2.5 text-[13px] text-[var(--muted-foreground)]">
        {live ? (
          <>
            <div
              role="progressbar"
              aria-label={t("Indexing now")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--muted)]"
            >
              <div className="h-full rounded-full bg-[var(--success)] transition-[width] duration-500" style={{ width: `${Math.max(4, percent)}%` }} />
            </div>
            <span className="shrink-0 tabular-nums">{percent}%</span>
            {minutesLeft !== null && (
              <span data-testid="kb-eta" className="shrink-0">
                {t("About {{count}} min left", { count: minutesLeft })}
              </span>
            )}
          </>
        ) : status === "error" ? (
          <>
            <span className="min-w-0 flex-1 truncate text-[var(--destructive)]" title={failure?.message}>
              {failure?.message || t("Failed")}
            </span>
            {canRetry ? (
              <button
                type="button"
                disabled={retrying}
                onClick={async () => {
                  setRetrying(true);
                  try {
                    await onRetry?.(knowledgeBaseRef(kb));
                  } finally {
                    setRetrying(false);
                  }
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] disabled:opacity-60"
              >
                {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                {retrying ? t("Retrying…") : t("Retry")}
              </button>
            ) : (
              <OpenLink onOpen={onOpen} />
            )}
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate">
              {updatedDate ? t("Updated {{date}}", { date: updatedDate }) : null}
            </span>
            <OpenLink onOpen={onOpen} />
          </>
        )}
      </div>
    </div>
  );
}

function OpenLink({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onOpen}
      className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-medium text-[var(--foreground)] hover:underline"
    >
      {t("Open")}
      <ChevronRight className="h-3.5 w-3.5" />
    </button>
  );
}
