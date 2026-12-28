"use client";

import { ADMIN_ONLY_KB_CONNECTORS, KB_DETAIL_SECTIONS, knowledgeBaseMatches, knowledgeBaseRef, type KbDetailSection, type KnowledgeBase, type KnowledgeBaseVisibility } from "@/lib/knowledge-helpers";
import { listKnowledgeBaseReferences, setKnowledgeBaseVisibility } from "@/features/knowledge/api/catalog";
import {
  describeOtherReferences,
  runWithWithdrawalConfirmation,
  type WithdrawalImpact,
} from "@/lib/withdrawal-confirmation";
import { moveKnowledgeBase, resourceUsage } from "@/lib/workspaces-api";
import { apiFetch, apiUrl } from "@/lib/api";
import type { EmbeddingModelSelection } from "@/features/knowledge/model/types";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm";
import { Loader2 } from "lucide-react";
import { useKnowledgeBases } from "@/hooks/useKnowledgeBases";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { updateRagProviderMode } from "@/features/knowledge/api/engines";
import KnowledgeHome, { type KnowledgeHomeSection } from "./KnowledgeHome";
import {
  decodeResourceSegment,
  knowledgeBaseRoute,
} from "@/lib/resource-routes";
import type {
  LinkedFolderInfo,
  SyncFolderResponse,
} from "@/features/knowledge/model/types";

const panelLoading = () => (
  <div
    className="flex min-h-0 flex-1 items-center justify-center"
    aria-busy="true"
  >
    <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
  </div>
);

// These panels are not part of the Knowledge overview's first interaction.
// Keep their large forms and engine controls out of the overview bundle, while
// still server-rendering the relevant panel for direct detail links.
const KnowledgeBaseDetail = dynamic(() => import("./KnowledgeBaseDetail"), {
  loading: panelLoading,
});
const EngineDetail = dynamic(
  () => import("@/features/knowledge/components/engines/EngineDetail"),
  {
    loading: panelLoading,
  },
);
const CreateKbModal = dynamic(() => import("./CreateKbModal"));
const ConnectKiwixModal = dynamic(() => import("./ConnectKiwixModal"));

export default function KnowledgePage() {
  const { t } = useTranslation();
  const router = useRouter();
  const routeParams = useParams<{ kbName?: string }>();
  const searchParams = useSearchParams();
  const initialKb = decodeResourceSegment(routeParams.kbName);
  const initialEngine = searchParams.get("engine");
  const tabParam = searchParams.get("tab");
  const initialDetailTab: KbDetailSection =
    (KB_DETAIL_SECTIONS as readonly string[]).includes(tabParam ?? "")
      ? (tabParam as KbDetailSection)
      : "files";
  const initialHomeSection: KnowledgeHomeSection =
    initialEngine || searchParams.get("section") === "engines"
      ? "knowledge-engines"
      : "knowledge-bases";

  const {
    kbs: allKbs,
    providers,
    uploadPolicy,
    loading,
    error,
    setError,
    tasksByKb,
    historyByKb,
    clearHistory,
    refresh,
    createKb,
    uploadFiles,
    setDefault,
    reindex,
    retry,
    deleteKb,
    connectObsidian,
    connectLinkedFolder,
    linkFolder,
    unlinkFolder,
    syncLinkedFolder,
    connectLightRagServer,
    connectWeKnora,
    connectMarginNote4,
    connectIma,
    connectKiwix,
  } = useKnowledgeBases();

  // Connected subagents are stored as ``type: subagent`` KBs so the chat
  // composer can select them, but they are agents, not knowledge bases — keep
  // them out of the Knowledge Center entirely.
  const kbs = useMemo(
    () => allKbs.filter((kb) => kb.metadata?.type !== "subagent"),
    [allKbs],
  );

  // Remote connectors (LightRAG Server, WeKnora, IMA, Kiwix) are
  // administrator-only on the server; learners create KBs on the engines
  // the administrator configured.
  const auth = useAuthStatus();
  const canConnectRemote =
    auth.statusAvailable && (!auth.enabled || auth.isAdmin);
  const creatableProviders = useMemo(
    () =>
      canConnectRemote
        ? providers
        : providers.filter((p) => !ADMIN_ONLY_KB_CONNECTORS.has(p.id)),
    [providers, canConnectRemote],
  );

  const [explicitSelection, setExplicitSelection] = useState<string | null>(
    initialKb,
  );
  const [directDetail, setDirectDetail] = useState<{
    requestedRef: string;
    kb: KnowledgeBase;
    catalog: KnowledgeBase[];
  } | null>(null);
  const directKb = useMemo(() => {
    if (directDetail?.requestedRef !== explicitSelection || directDetail?.catalog !== allKbs) {
      return null;
    }
    return directDetail.kb;
  }, [directDetail, explicitSelection, allKbs]);
  const [selectedEngineId, setSelectedEngineId] = useState<string | null>(
    initialEngine,
  );
  const [homeSection, setHomeSection] =
    useState<KnowledgeHomeSection>(initialHomeSection);
  // The detail tab lives in the URL (`?tab=`): a remount (the canonical-ref
  // route replace below, a reload) restores it instead of falling back to
  // Files and discarding what the user opened (B3-P15).
  const [detailTab, setDetailTab] = useState<KbDetailSection>(initialDetailTab);
  const [createOpen, setCreateOpen] = useState(false);
  const [kiwixOpen, setKiwixOpen] = useState(false);
  const [createPreset, setCreatePreset] = useState<{
    mode: "new" | "link";
    source?: string;
  } | null>(null);

  const openCreate = useCallback(() => {
    setCreatePreset(null);
    setCreateOpen(true);
  }, []);
  const openSource = useCallback((source: "obsidian" | "marginnote4" | "kiwix") => {
    if (source === "kiwix") {
      setKiwixOpen(true);
      return;
    }
    setCreatePreset({ mode: "link", source });
    setCreateOpen(true);
  }, []);
  // Lands on the Overview console unless deep-linked to a KB or an engine.
  const [view, setView] = useState<"home" | "kb" | "engine">(
    initialEngine ? "engine" : initialKb ? "kb" : "home",
  );

  // Dynamic segment changes do not necessarily remount this client page.
  // Follow the route on browser history navigation instead of restoring a
  // stale in-memory selection over it.
  useEffect(() => {
    if (initialKb) {
      setExplicitSelection(initialKb);
      setView("kb");
    } else if (view === "kb") {
      setExplicitSelection(null);
      setView("home");
    }
    // Only a route transition should drive this synchronization.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKb]);

  const openKb = useCallback((name: string) => {
    setHomeSection("knowledge-bases");
    setDetailTab("files");
    setExplicitSelection(name);
    setView("kb");
  }, []);

  const openEngine = useCallback((id: string) => {
    setHomeSection("knowledge-engines");
    setSelectedEngineId(id);
    setView("engine");
  }, []);

  // Derive the effective selection: respect the user's pick if it still
  // exists, otherwise fall back to the default KB (or the first one). No
  // useEffect chains — keeps state out of effects.
  const selectedKbName = useMemo<string | null>(() => {
    // Do not erase a direct `/knowledge-bases/<name>` visit while the catalog
    // request is still in flight. Once loading finishes, the normal existence
    // check below may repair an actually stale name to the default KB.
    if (loading && explicitSelection) return explicitSelection;
    const exact = kbs.find((kb) => knowledgeBaseMatches(kb, explicitSelection ?? ""));
    if (exact) return knowledgeBaseRef(exact);
    if (directKb) return knowledgeBaseRef(directKb);
    if (explicitSelection) return explicitSelection;
    if (!kbs.length) return null;
    return knowledgeBaseRef(kbs.find((kb) => kb.is_default) ?? kbs[0]);
  }, [explicitSelection, kbs, loading, directKb]);

  const selectedKb = useMemo(
    () => kbs.find((kb) => knowledgeBaseMatches(kb, selectedKbName ?? "")) ?? directKb,
    [kbs, selectedKbName, directKb],
  );

  // Detail authorization is broader than catalog membership. Resolve saved
  // move aliases and authorized private links without adding catalog entries.
  useEffect(() => {
    setDirectDetail(null);
    if (
      loading ||
      !explicitSelection ||
      kbs.some((kb) => knowledgeBaseMatches(kb, explicitSelection))
    ) return;
    let cancelled = false;
    void apiFetch(
      apiUrl(`/api/knowledge-bases/${encodeURIComponent(explicitSelection)}?resource_library=true`),
    )
      .then((response) => response.ok ? response.json() : null)
      .then((detail: KnowledgeBase | null) => {
        const ref = detail?.ref || detail?.id;
        if (!cancelled && ref && detail && detail.metadata?.type !== "subagent") {
          if (kbs.some((kb) => knowledgeBaseMatches(kb, ref))) {
            setExplicitSelection(ref);
          } else {
            setDirectDetail({ requestedRef: explicitSelection, kb: detail, catalog: allKbs });
          }
        }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [explicitSelection, kbs, loading, allKbs]);

  // The effective engine selection: respect the pick if it still exists.
  const selectedProvider = useMemo(
    () => providers.find((p) => p.id === selectedEngineId) ?? null,
    [providers, selectedEngineId],
  );

  // Keep the KB identity in the path. Engine selection and overview section
  // remain query state because they are views/filters, not KB resources.
  const urlKb = view === "kb" ? (selectedKbName ?? null) : null;
  const urlEngine = view === "engine" ? (selectedProvider?.id ?? null) : null;
  const urlSection =
    view === "home" && homeSection === "knowledge-engines" ? "engines" : null;
  const urlTab = view === "kb" && detailTab !== "files" ? detailTab : null;
  // A dynamic-segment change remounts this page (Next keys each segment by its
  // param). While the URL still names an alias of the selected KB, the detail
  // is not shown, so nothing the user does there is lost to that remount.
  const canonicalRoutePending = view === "kb" && urlKb !== null && initialKb !== urlKb;
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      initialKb === urlKb &&
      searchParams.get("engine") === urlEngine &&
      searchParams.get("section") === urlSection &&
      searchParams.get("tab") === urlTab
    ) {
      return;
    }
    const params = new URLSearchParams(Array.from(searchParams.entries()));
    params.delete("kb");
    if (urlEngine) params.set("engine", urlEngine);
    else params.delete("engine");
    if (urlSection) params.set("section", urlSection);
    else params.delete("section");
    if (urlTab) params.set("tab", urlTab);
    else params.delete("tab");
    const search = params.toString();
    const pathname = knowledgeBaseRoute(urlKb);
    router.replace(search ? `${pathname}?${search}` : pathname, {
      scroll: false,
    });
  }, [initialKb, router, searchParams, urlKb, urlEngine, urlSection, urlTab]);

  const handleCreate = useCallback(
    async (params: {
      name: string;
      provider: string;
      files: File[];
      storageWorkspaceId?: string;
      pageindexMode?: "flash" | "standard";
      searchMode?: string;
    }) => {
      try {
        const result = await createKb(params);
        openKb(result.ref || result.id || `account:kb:${params.name}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [createKb, openKb, setError],
  );

  const handleMove = useCallback(
    async (sourceId: string, targetWorkspaceId: string) => {
      try {
        const result = await moveKnowledgeBase(sourceId, targetWorkspaceId);
        await refresh({ force: true });
        openKb(result.target_id);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [openKb, refresh, setError],
  );

  const handleVisibilityChange = useCallback(
    async (
      name: string,
      visibility: KnowledgeBaseVisibility,
      options?: { confirmed?: WithdrawalImpact },
    ) => {
      await setKnowledgeBaseVisibility(name, visibility, options);
      await refresh({ force: true, showSpinner: false });
    },
    [refresh],
  );

  const handleSetDefault = useCallback(
    async (name: string) => {
      try {
        await setDefault(name);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [setDefault, setError],
  );

  const handleDelete = useCallback(
    async (name: string) => {
      try {
        const kb = kbs.find((item) => knowledgeBaseMatches(item, name)) ??
          (selectedKb && knowledgeBaseMatches(selectedKb, name) ? selectedKb : null);
        const usageId = kb?.id && !kb.id.startsWith("kb:") ? kb.id : name;
        const [workspaces, references] = await Promise.all([
          resourceUsage("knowledge_bases", usageId),
          listKnowledgeBaseReferences(name),
        ]);
        const impact = workspaces.length
          ? "\n\n" +
            t("Used by workspaces: {{names}}", { names: workspaces.join(", ") })
          : "";
        // Rule R1: references never block the owner. Own ones are listed;
        // other accounts' are counts only and show the KB as unavailable.
        const own = references.references;
        const others = describeOtherReferences(references.other_references, t);
        const referenced = (own.length ? "\n\n" + t("Referenced by: {{items}}", {
          items: own.map((item) => `${item.referrer_kind}:${item.referrer_id}`).join(", "),
        }) : "") + (others ? "\n\n" + others : "");
        const question = own.length || others
          ? t("Delete anyway? Every item that references it will lose this material.")
          : t('Delete knowledge base "{{name}}"?', { name: kb?.name ?? name });
        if (!(await confirmAction(question + impact + referenced, t("Delete knowledge base"), { requireText: kb?.name ?? name }))) return;
        const deleted = await runWithWithdrawalConfirmation(
          (confirmed) => (confirmed ? deleteKb(name, { confirmed }) : deleteKb(name)),
          t,
        );
        if (!deleted) return;
        if (name === selectedKbName || (kb && knowledgeBaseMatches(kb, explicitSelection ?? ""))) {
          setDirectDetail(null);
          setExplicitSelection(null);
          setView("home");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [deleteKb, explicitSelection, kbs, selectedKb, selectedKbName, setError, t],
  );

  const handleUpload = useCallback(
    async (kbName: string, files: File[], destSubdir?: string) => {
      try {
        await uploadFiles(kbName, files, undefined, destSubdir);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [setError, uploadFiles],
  );

  const handleLinkFolder = useCallback(
    async (kbName: string, folderPath: string): Promise<LinkedFolderInfo> => {
      try {
        return await linkFolder(kbName, folderPath);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [linkFolder, setError],
  );

  const handleUnlinkFolder = useCallback(
    async (kbName: string, folderId: string): Promise<void> => {
      try {
        await unlinkFolder(kbName, folderId);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [setError, unlinkFolder],
  );

  const handleSyncFolder = useCallback(
    async (kbName: string, folderId: string): Promise<SyncFolderResponse> => {
      try {
        return await syncLinkedFolder(kbName, folderId);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [setError, syncLinkedFolder],
  );

  const handleReindex = useCallback(
    async (
      kbName: string,
      configFingerprint?: string,
      embeddingModel?: EmbeddingModelSelection,
    ) => {
      try {
        await reindex(kbName, configFingerprint, embeddingModel);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        throw err;
      }
    },
    [reindex, setError],
  );

  const handleRetry = useCallback(
    async (kbName: string) => {
      try {
        await retry(kbName);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [retry, setError],
  );

  const handleSelectMode = useCallback(
    async (id: string, mode: string) => {
      try {
        await updateRagProviderMode(id, mode);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [refresh, setError],
  );

  return (
    <div className="flex h-full flex-col bg-[var(--background)]">
      {error && (
        <div className="flex items-center justify-between gap-3 border-b border-destructive-line bg-destructive-soft px-4 py-2 text-[13px] text-destructive-text">
          <span className="truncate">{error}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refresh({ force: true })}
              className="rounded-xs border border-destructive-line px-2 py-0.5 text-[12px] font-medium hover:bg-destructive-soft"
            >
              {t("Retry")}
            </button>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-xs px-2 py-0.5 text-[12px] font-medium hover:bg-destructive-soft"
            >
              {t("Dismiss")}
            </button>
          </div>
        </div>
      )}

      {(loading && view !== "home") || canonicalRoutePending ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 [&>*]:min-w-0 [&>*]:flex-1">
          {view === "home" ? (
            <KnowledgeHome
              loading={loading}
              kbs={kbs}
              providers={providers}
              onOpenKb={openKb}
              onOpenEngine={openEngine}
              onOpenSource={openSource}
              onCreate={openCreate}
              onRetry={handleRetry}
              canConnectRemote={canConnectRemote}
              activeSection={homeSection}
              onSectionChange={setHomeSection}
            />
          ) : view === "engine" && selectedProvider ? (
            <EngineDetail
              provider={selectedProvider}
              kbs={kbs}
              onBack={() => {
                setHomeSection("knowledge-engines");
                setView("home");
              }}
              onOpenKb={openKb}
              onSelectMode={handleSelectMode}
              onChanged={() => void refresh({ force: true })}
              onError={(message) => setError(message)}
            />
          ) : view === "engine" ? (
            // Selected engine vanished (e.g. provider list changed); bounce home.
            <KnowledgeHome
              kbs={kbs}
              providers={providers}
              onOpenKb={openKb}
              onOpenEngine={openEngine}
              onOpenSource={openSource}
              onCreate={openCreate}
              onRetry={handleRetry}
              canConnectRemote={canConnectRemote}
              activeSection={homeSection}
              onSectionChange={setHomeSection}
            />
          ) : (
            <KnowledgeBaseDetail
              kb={selectedKb}
              section={detailTab}
              onSectionChange={setDetailTab}
              uploadPolicy={uploadPolicy}
              task={
                selectedKb ? tasksByKb[knowledgeBaseRef(selectedKb)] : undefined
              }
              history={
                selectedKb
                  ? (historyByKb[knowledgeBaseRef(selectedKb)] ?? [])
                  : []
              }
              onCreate={openCreate}
              onUpload={handleUpload}
              onLinkFolder={handleLinkFolder}
              onUnlinkFolder={handleUnlinkFolder}
              onSyncFolder={handleSyncFolder}
              onReindex={handleReindex}
              onRetry={handleRetry}
              onSetDefault={handleSetDefault}
              onDelete={handleDelete}
              onMove={handleMove}
              onVisibilityChange={handleVisibilityChange}
              onClearHistory={clearHistory}
              onBack={() => {
                setHomeSection("knowledge-bases");
                setView("home");
              }}
            />
          )}
        </div>
      )}

      {createOpen ? (
        <CreateKbModal
          isOpen
          onClose={() => setCreateOpen(false)}
          providers={creatableProviders}
          uploadPolicy={uploadPolicy}
          onCreate={handleCreate}
          onConnectLinkedFolder={connectLinkedFolder}
          onConnectObsidian={connectObsidian}
          onConnectLightRagServer={connectLightRagServer}
          onConnectWeKnora={connectWeKnora}
          onConnectMarginNote4={connectMarginNote4}
          onConnectIma={connectIma}
          initialMode={createPreset?.mode}
          initialSource={createPreset?.source}
          onConfigureProvider={(providerId) => {
            setCreateOpen(false);
            openEngine(providerId);
          }}
        />
      ) : null}
      {kiwixOpen ? (
        <ConnectKiwixModal
          onClose={() => setKiwixOpen(false)}
          onConnect={async (params) => {
            await connectKiwix(params);
            openKb(`account:kb:${params.name}`);
          }}
        />
      ) : null}
    </div>
  );
}
