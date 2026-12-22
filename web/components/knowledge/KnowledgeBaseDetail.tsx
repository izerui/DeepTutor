"use client";

import Tooltip from "@/shared/ui/Tooltip";
import { knowledgeBaseRef } from "@/lib/knowledge-helpers";
import type { WithdrawalImpact } from "@/lib/withdrawal-confirmation";
import type { EmbeddingModelSelection } from "@/features/knowledge/model/types";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pageActionClass } from "@/components/layout/FeaturePage";
import LightRagEmbeddingWarning from "./LightRagEmbeddingWarning";
import {
  ArrowLeft,
  Database,
  FileText,
  FolderSync,
  Github,
  Globe,
  History as HistoryIcon,
  LayoutDashboard,
  Layers,
  Loader2,
  RefreshCw,
  ScrollText,
  Smartphone,
  Upload,
} from "lucide-react";
import type {
  LinkedFolderInfo,
  KnowledgeUploadPolicy,
  SyncFolderResponse,
} from "@/features/knowledge/model/types";
import {
  formatKnowledgeTimestamp,
  isMarginNoteKb,
  kbDocCount,
  kbProvider,
  kbDetailSections,
  providerUsesEmbeddingMetadata,
  resolveKbStatus,
  type KbDetailSection,
  type KnowledgeBase,
} from "@/lib/knowledge-helpers";
import type { TaskState } from "@/hooks/useKnowledgeProgress";
import type { HistoryEntry } from "@/hooks/useKnowledgeHistory";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import KbStatusBadge from "./KbStatusBadge";
import KbTaskLogs from "./KbTaskLogs";
import KbIndexingRun from "./KbIndexingRun";
import KbIndexFailureBanner from "./KbIndexFailureBanner";
import KbDocumentsTab from "./KbDocumentsTab";
import KbHistoryTab from "./KbHistoryTab";
import KbSourceTags from "./KbSourceTags";
import KbDocumentsSection from "./KbDocumentsSection";
import KbIndexVersionsSection from "./KbIndexVersionsSection";
import KbSettingsSection from "./KbSettingsSection";
import KbGitHubSourcesSection from "./KbGitHubSourcesSection";
import KbLinkedFoldersSection from "./KbLinkedFoldersSection";
import KbWebSourcesSection from "./KbWebSourcesSection";
import KbMarginNoteDevicesSection from "./KbMarginNoteDevicesSection";
import KbKiwixArticlesSection from "./KbKiwixArticlesSection";
import type { KnowledgeBaseVisibility } from "@/lib/knowledge-helpers";
import KnowledgeEngineIcon, {
  knowledgeSourceIconId,
} from "./KnowledgeEngineIcon";

interface KnowledgeBaseDetailProps {
  kb: KnowledgeBase | null;
  uploadPolicy: KnowledgeUploadPolicy;
  task?: TaskState;
  history: HistoryEntry[];
  onCreate?: () => void;
  onUpload: (
    kbName: string,
    files: File[],
    destSubdir?: string,
  ) => Promise<void>;
  onLinkFolder: (
    kbName: string,
    folderPath: string,
  ) => Promise<LinkedFolderInfo>;
  onUnlinkFolder: (kbName: string, folderId: string) => Promise<void>;
  onSyncFolder: (
    kbName: string,
    folderId: string,
  ) => Promise<SyncFolderResponse>;
  onReindex: (
    kbName: string,
    configFingerprint?: string,
    embeddingModel?: EmbeddingModelSelection,
  ) => Promise<void>;
  onRetry: (kbName: string) => Promise<void>;
  onSetDefault: (kbName: string) => Promise<void>;
  onDelete: (kbName: string) => Promise<void>;
  onMove?: (kbName: string, targetWorkspaceId: string) => Promise<void>;
  onVisibilityChange?: (
    kbName: string, visibility: KnowledgeBaseVisibility,
    options?: { confirmed?: WithdrawalImpact },
  ) => Promise<void>;
  onClearHistory: (kbName: string) => void;
  onBack?: () => void;
  /**
   * Controlled tab. The page keeps it in the URL (`?tab=`) so a remount —
   * e.g. the canonical-ref route replace — cannot drop the user's choice.
   */
  section?: KbDetailSection;
  onSectionChange?: (section: KbDetailSection) => void;
}

const SECTION_CHROME: Record<
  KbDetailSection,
  { label: string; Icon: typeof FileText }
> = {
  files: { label: "Documents", Icon: FileText },
  history: { label: "Update history", Icon: HistoryIcon },
  logs: { label: "Task log", Icon: ScrollText },
  add: { label: "Add documents", Icon: Upload },
  folders: { label: "Linked folders", Icon: FolderSync },
  github: { label: "GitHub", Icon: Github },
  web: { label: "Web", Icon: Globe },
  versions: { label: "Index versions", Icon: Layers },
  devices: { label: "Devices", Icon: Smartphone },
  kiwix: { label: "Articles", Icon: FileText },
  // Overview (2026-12 layout): the numbers, then the settings it always held.
  settings: { label: "Overview", Icon: LayoutDashboard },
};

/**
 * Four tabs at most (navigation-and-layout §5 C): what is in it, where it
 * comes from, what happened to it, and its settings. A tab holding several
 * sections shows them as a second, smaller switch. Section keys stay the
 * URL's `?tab=` values, so old links still land on the right section.
 */
const SECTION_GROUPS: Array<{ key: string; label: string; sections: KbDetailSection[] }> = [
  { key: "documents", label: "Documents", sections: ["files", "devices", "kiwix"] },
  { key: "sources", label: "Sources", sections: ["add", "folders", "github", "web"] },
  { key: "activity", label: "Activity", sections: ["history", "versions", "logs"] },
  { key: "settings", label: "Overview", sections: ["settings"] },
];

export default function KnowledgeBaseDetail({
  kb,
  uploadPolicy,
  task,
  history,
  onCreate,
  onUpload,
  onLinkFolder,
  onUnlinkFolder,
  onSyncFolder,
  onReindex,
  onRetry,
  onSetDefault,
  onDelete,
  onMove,
  onVisibilityChange,
  onClearHistory,
  onBack,
  section: controlledSection,
  onSectionChange,
}: KnowledgeBaseDetailProps) {
  const { t } = useTranslation();
  const [localSection, setLocalSection] = useState<KbDetailSection>("files");
  const section = controlledSection ?? localSection;
  const setSection = (next: KbDetailSection) => {
    setLocalSection(next);
    onSectionChange?.(next);
  };
  const [retrySubmitting, setRetrySubmitting] = useState(false);

  if (!kb) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[var(--background)] p-6">
        <div className="max-w-sm rounded-2xl border border-dashed border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_40%,transparent)] p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]">
            <Database className="h-5 w-5" />
          </div>
          <div className="text-[14px] font-medium text-[var(--foreground)]">
            {t("No knowledge base selected")}
          </div>
          <p className="mx-auto mt-2 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
            {t(
              "Pick a knowledge base from the list, or create a new one to get started.",
            )}
          </p>
          {onCreate && <button
            type="button"
            onClick={onCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-[var(--action)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--action-foreground)] transition-opacity hover:opacity-90"
          >
            {t("Create your first knowledge base")}
          </button>}
        </div>
      </main>
    );
  }

  const meta = kb.metadata || {};
  const isMarginNote = isMarginNoteKb(kb);
  // A MarginNote library records no engine and no embedding: defaulting to
  // "llamaindex · Default embedding" here described a pipeline it never runs.
  const provider = kb.metadata?.type === "kiwix"
    ? t("Kiwix / ZIM")
    : isMarginNote
    ? t("MarginNote 4")
    : kb.statistics?.rag_provider || "llamaindex";
  const pageIndexProvider =
    isMarginNote || kb.metadata?.type === "kiwix" || !providerUsesEmbeddingMetadata(provider);
  const embeddingLabel = meta.embedding_model
    ? typeof meta.embedding_dim === "number"
      ? `${meta.embedding_model} · ${meta.embedding_dim}${t("d")}`
      : meta.embedding_model
    : t("Default embedding");
  const updatedLabel =
    formatKnowledgeTimestamp(meta.last_updated) || t("Unknown time");
  const lastIndexedLabel = formatKnowledgeTimestamp(meta.last_indexed_at);

  const isReindexingLocally =
    (task?.kind === "reindex" || task?.kind === "retry") &&
    task.executing === true;
  const status = resolveKbStatus(kb);
  // Nothing to re-run: its content arrives from the add-on, not an index.
  const canRetry = status === "error" && !kb.read_only && !isMarginNote && kb.metadata?.type !== "kiwix";

  const handleRetry = async () => {
    if (!canRetry || retrySubmitting || isReindexingLocally) return;
    if (kbProvider(kb) === "lightrag") {
      setSection("versions");
      return;
    }
    setRetrySubmitting(true);
    try {
      await onRetry(knowledgeBaseRef(kb));
    } finally {
      setRetrySubmitting(false);
    }
  };

  const sections = kbDetailSections(kb);
  // Switching to a KB without the selected section (a MarginNote library has
  // no Files tab) falls back to its first, instead of rendering nothing.
  const activeSection = sections.includes(section) ? section : sections[0];
  const groups = SECTION_GROUPS.map((group) => ({
    ...group,
    sections: group.sections.filter((key) => sections.includes(key)),
  })).filter((group) => group.sections.length > 0);
  const activeGroup = groups.find((group) => group.sections.includes(activeSection));
  const docCount = kbDocCount(kb);
  const versionCount = kb.statistics?.index_versions?.length ?? 0;

  return (
    <main className="flex h-full flex-1 flex-col overflow-hidden bg-[var(--background)]">
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 md:px-9">
        <div className="w-full">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex items-center gap-1 text-[13px] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Knowledge bases")}
          </button>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <KnowledgeEngineIcon
              engine={knowledgeSourceIconId({
                provider: kbProvider(kb),
                type: kb.metadata?.type,
              })}
              size={56}
              className="shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-serif text-[28px] font-bold leading-tight text-[var(--foreground)]">
                {kb.name}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <KbStatusBadge
                  kb={kb}
                  isReindexingLocally={isReindexingLocally}
                />
                <KbSourceTags kb={kb} />
              </div>
              <p className="mt-1.5 text-[13px] text-[var(--muted-foreground)]">
                {provider}
                {!pageIndexProvider ? ` · ${embeddingLabel}` : ""} ·{" "}
                {t("Updated")} {updatedLabel}
                {lastIndexedLabel
                  ? ` · ${t("Last indexed")} ${lastIndexedLabel}`
                  : ""}
              </p>
              <LightRagEmbeddingWarning kb={kb} />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {canRetry && (
            <Tooltip label={t(
                "Retry indexing from the documents already stored in this knowledge base.",
              )} side="top">
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrySubmitting || isReindexingLocally}
                className="dt-page-action inline-flex shrink-0 items-center gap-2 rounded-sm border border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[var(--card)] px-4 py-2 text-[14px] font-medium text-[var(--destructive)] transition-colors hover:bg-[color-mix(in_srgb,var(--destructive)_5%,transparent)] disabled:opacity-50"
              >
                {retrySubmitting || isReindexingLocally ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {retrySubmitting || isReindexingLocally
                  ? t("Retrying…")
                  : t(
                      kbProvider(kb) === "lightrag"
                        ? "Review rebuild"
                        : "Retry indexing",
                    )}
              </button>
            </Tooltip>
          )}
          {sections.includes("add") && (
            <button
              type="button"
              onClick={() => setSection("add")}
              className={pageActionClass("primary")}
            >
              <Upload className="h-3.5 w-3.5" />
              {t("Upload")}
            </button>
          )}
          </div>
        </div>

        {/* Section nav: up to four tabs, then the sections of the open one. */}
        <nav aria-label={t("Knowledge base")} className="mt-5 flex gap-1 overflow-x-auto border-b border-[var(--border)]">
          {groups.map((group) => {
            const active = group.key === activeGroup?.key;
            const { Icon } = SECTION_CHROME[group.sections[0]];
            return (
              <button
                key={group.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setSection(group.sections[0])}
                className={`-mb-px inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "border-b-2 border-[var(--foreground)] text-[var(--foreground)]"
                    : "border-b-2 border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                <Icon size={13} />
                {t(group.label)}
              </button>
            );
          })}
        </nav>
        {activeGroup && activeGroup.sections.length > 1 && (
          <SegmentedTabs
            className="mt-3"
            ariaLabel={t(activeGroup.label) as string}
            items={activeGroup.sections.map((key) => ({ key, label: t(SECTION_CHROME[key].label) }))}
            value={activeSection}
            onChange={(key) => setSection(key as KbDetailSection)}
          />
        )}
        </div>
      </div>

      {/* Body */}
      <KbTaskLogs key={knowledgeBaseRef(kb)} kb={kb} task={task} />
      {/* The add/versions sections render their own banner with actions. */}
      {activeSection === "files" && status === "error" && (
        <div className="shrink-0 px-6 pt-4 md:px-9">
          <div className="w-full">
            <KbIndexFailureBanner kb={kb} />
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        {activeSection === "files" ? (
          <div className="h-full w-full px-6 pb-6 pt-4 md:px-9">
            <KbDocumentsTab
              key={knowledgeBaseRef(kb)}
              kb={kb}
              task={task}
              uploadPolicy={uploadPolicy}
              onUpload={(files, destSubdir) =>
                onUpload(knowledgeBaseRef(kb), files, destSubdir)
              }
              onOpenAddDocuments={
                sections.includes("add") ? () => setSection("add") : undefined
              }
            />
          </div>
        ) : (
          <div className="h-full overflow-y-auto px-6 py-5 md:px-9">
            <div className="mx-auto max-w-3xl">
              {activeSection === "history" && (
                <KbHistoryTab
                  kb={kb}
                  history={history}
                  onClearHistory={() => onClearHistory(knowledgeBaseRef(kb))}
                />
              )}
              {activeSection === "logs" && (
                <div className="space-y-3">
                  <p className="text-[13px] text-[var(--muted-foreground)]">
                    {t(
                      "The live log of a running task also shows above every tab. Below is the durable record of the latest indexing run.",
                    )}
                  </p>
                  <KbIndexingRun
                    key={`run-${knowledgeBaseRef(kb)}`}
                    kbName={knowledgeBaseRef(kb)}
                    readOnly={kb.read_only}
                    defaultOpen
                    className="rounded-3xl border border-[var(--border)] bg-[var(--card)] px-5 py-3 text-[13px] leading-relaxed"
                  />
                </div>
              )}
              {activeSection === "add" && (
                <KbDocumentsSection
                  kb={kb}
                  uploadPolicy={uploadPolicy}
                  task={task}
                  history={history}
                  onClearHistory={() => onClearHistory(knowledgeBaseRef(kb))}
                  onRetry={handleRetry}
                  onUpload={(files, destSubdir) =>
                    onUpload(knowledgeBaseRef(kb), files, destSubdir)
                  }
                />
              )}
              {activeSection === "folders" && (
                <KbLinkedFoldersSection
                  key={knowledgeBaseRef(kb)}
                  kb={kb}
                  task={task}
                  onLinkFolder={async (folderPath) => {
                    await onLinkFolder(knowledgeBaseRef(kb), folderPath);
                  }}
                  onUnlinkFolder={(folderId) => onUnlinkFolder(knowledgeBaseRef(kb), folderId)}
                  onSyncFolder={(folderId) => onSyncFolder(knowledgeBaseRef(kb), folderId)}
                />
              )}
              {activeSection === "versions" && (
                <KbIndexVersionsSection
                  kb={kb}
                  task={task}
                  onReindex={(configFingerprint, embeddingModel) =>
                    status === "error" &&
                          kbProvider(kb) !== "lightrag" &&
                          !embeddingModel
                        ? handleRetry()
                        : onReindex(
                            knowledgeBaseRef(kb),
                            configFingerprint,
                            embeddingModel,
                          )
                  }
                />
              )}
              {activeSection === "github" && (
                <KbGitHubSourcesSection kbName={knowledgeBaseRef(kb)} />
              )}
              {activeSection === "web" && (
                <KbWebSourcesSection kbName={knowledgeBaseRef(kb)} />
              )}
              {activeSection === "devices" && (
                <KbMarginNoteDevicesSection
                  key={knowledgeBaseRef(kb)}
                  kb={kb}
                />
              )}
              {activeSection === "kiwix" && (
                <KbKiwixArticlesSection key={knowledgeBaseRef(kb)} kb={kb} />
              )}
              {activeSection === "settings" && (
                <dl
                  data-testid="kb-overview-stats"
                  className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4"
                >
                  {[
                    [docCount ?? "—", t("Documents")],
                    [kb.statistics?.images ?? "—", t("Images")],
                    [versionCount || "—", t("Index versions")],
                    [lastIndexedLabel || updatedLabel, t("Last indexed")],
                  ].map(([value, label]) => (
                    <div
                      key={String(label)}
                      className="flex min-w-0 flex-col-reverse rounded-3xl border border-[var(--border)] bg-[var(--card)] px-4 py-3"
                    >
                      <dt className="text-[12px] text-[var(--muted-foreground)]">
                        {label}
                      </dt>
                      <dd className="truncate font-serif text-[20px] font-bold text-[var(--foreground)]">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {activeSection === "settings" && (
                <KbSettingsSection
                  kb={kb}
                  onMove={!kb.read_only && onMove ? (targetWorkspaceId) => onMove(kb.id && !kb.id.startsWith("kb:") ? kb.id : knowledgeBaseRef(kb), targetWorkspaceId) : undefined}
                  onSetDefault={!kb.read_only && kb.can_set_default ? () => onSetDefault(knowledgeBaseRef(kb)) : undefined}
                  onDelete={!kb.read_only || kb.can_retire ? () => onDelete(knowledgeBaseRef(kb)) : undefined}
                  onVisibilityChange={(!kb.read_only || kb.can_retire) && onVisibilityChange ? (visibility, options) => onVisibilityChange(knowledgeBaseRef(kb), visibility, options) : undefined}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
