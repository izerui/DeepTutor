"use client";

/**
 * Partner detail: a chat-first page with Configure and Channels tabs.
 * Header carries identity + run state; everything else lives in the tabs.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Archive,
  BookmarkPlus,
  Copy,
  Download,
  History as HistoryIcon,
  Link2,
  Loader2,
  MessageCircle,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Settings2,
  Square,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/shared/ui/Tooltip";
import {
  archivePartnerSession,
  destroyPartner,
  getPartner,
  getPartnerSessions,
  getPartnerWebContinuity,
  setPartnerWebContinuity,
  startPartner,
  stopPartner,
  type PartnerInfo,
} from "@/lib/partners-api";
import {
  downloadChatMarkdown,
  type ExportableMessage,
} from "@/lib/chat-export";
import {
  freshPartnerSessionKey,
  initializePartnerSessionKey,
  persistPartnerSessionKey,
} from "@/lib/partner-session";
import PartnerAvatar from "@/components/partners/PartnerAvatar";
import PartnerSummaryCard from "@/components/partners/PartnerSummaryCard";
import { notifyPartnersChanged, PartnerStatus } from "@/components/partners/PartnersRail";
import {
  pageActionClass,
  SEGMENT_TRACK_CLASS,
  segmentTabClass,
} from "@/components/layout/FeaturePage";
import PartnerChat from "@/components/partners/PartnerChat";
import PartnerChannels from "@/components/partners/PartnerChannels";
import PartnerConfigure from "@/components/partners/PartnerConfigure";
import PartnerArchives from "@/components/partners/PartnerArchives";
import PartnerLinkModal from "@/components/partners/PartnerLinkModal";
import PartnerSessionHistory from "@/components/partners/PartnerSessionHistory";
import SaveToNotebookModal, {
  type NotebookSaveMessage,
  type NotebookSavePayload,
} from "@/components/notebook/SaveToNotebookModal";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { decodeResourceSegment } from "@/lib/resource-routes";

type Tab = "chat" | "configure" | "channels" | "archive";

function PartnerDetail() {
  const params = useParams<{ partnerId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useTranslation();
  const partnerId = decodeResourceSegment(params.partnerId) ?? params.partnerId;
  const auth = useAuthStatus();

  const initialTab = (searchParams.get("tab") as Tab) || "chat";
  const [tab, setTab] = useState<Tab>(
    ["chat", "configure", "channels", "archive"].includes(initialTab)
      ? initialTab
      : "chat",
  );
  const [partner, setPartner] = useState<PartnerInfo | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  // A partner shared with you is a companion, not a project: you talk to it and
  // read your own history, but its soul, channels and library stay its owner's.
  const canManage = partner?.can_manage !== false;
  // ``?tab=`` is user-supplied, so a management tab on a shared partner (or
  // before the partner has loaded) resolves to Chat rather than an empty pane.
  const activeTab: Tab =
    !canManage && (tab === "configure" || tab === "channels") ? "chat" : tab;
  const [loading, setLoading] = useState(true);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [toast, setToast] = useState("");
  // Conversation transcripts lifted from the Chat / Archive tabs so the header
  // can export whichever surface is active.
  const [chatMessages, setChatMessages] = useState<ExportableMessage[]>([]);
  const [archiveMessages, setArchiveMessages] = useState<ExportableMessage[]>(
    [],
  );
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(false);
  // The active web session key lives here so the Archive tab's Resume can
  // point the (always-mounted) Chat tab at a different conversation.
  const [sessionKey, setSessionKey] = useState("");
  const [localSessionKey, setLocalSessionKey] = useState("");
  const [continuityEnabled, setContinuityEnabled] = useState(false);
  const [continuityReady, setContinuityReady] = useState(false);
  const [continuityBusy, setContinuityBusy] = useState(false);
  const [continuityError, setContinuityError] = useState(false);
  const [runtimeContinuityError, setRuntimeContinuityError] = useState(false);
  const [continuityRetry, setContinuityRetry] = useState(0);
  const [switchingSession, setSwitchingSession] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const selectionEpochRef = useRef(0);
  const refreshInFlightRef = useRef(false);
  const selectionMutationRef = useRef(false);
  const accountId = auth.userId ?? (!auth.enabled && auth.statusAvailable ? "local-admin" : null);

  useEffect(() => {
    if (auth.loading) return;
    if (!accountId) {
      setContinuityError(true);
      return;
    }
    let cancelled = false;
    setContinuityReady(false);
    setContinuityError(false);
    setRuntimeContinuityError(false);
    void (async () => {
      const localKey = await initializePartnerSessionKey(
        partnerId,
        accountId,
        {
          enabled: auth.enabled,
          isAdmin: auth.isAdmin,
          statusAvailable: auth.statusAvailable,
        },
        async () => (await getPartnerSessions(partnerId)).map((item) => item.session_key),
      );
      const state = await getPartnerWebContinuity(partnerId);
      if (cancelled) return;
      setLocalSessionKey(localKey);
      setContinuityEnabled(state.enabled);
      setSessionKey(state.enabled && state.session_key ? state.session_key : localKey);
      setContinuityReady(true);
    })().catch(() => {
      if (!cancelled) setContinuityError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [partnerId, auth.loading, auth.enabled, auth.isAdmin, auth.statusAvailable, accountId, continuityRetry]);

  const refreshAuthoritative = useCallback(async (required = false) => {
    if (!required && (refreshInFlightRef.current || selectionMutationRef.current)) return;
    refreshInFlightRef.current = true;
    const epoch = selectionEpochRef.current;
    try {
      const state = await getPartnerWebContinuity(partnerId);
      if (epoch !== selectionEpochRef.current) return;
      setContinuityEnabled(state.enabled);
      setSessionKey(state.enabled && state.session_key ? state.session_key : localSessionKey);
      setRuntimeContinuityError(false);
    } catch (error) {
      if (required) {
        setRuntimeContinuityError(true);
        setToast(error instanceof Error ? error.message : t("Load failed"));
      }
    } finally {
      refreshInFlightRef.current = false;
    }
  }, [partnerId, localSessionKey, t]);

  // A second browser can change the selected conversation. Pick it up when
  // this page becomes active, without moving a turn that is still streaming.
  useEffect(() => {
    if (!continuityReady) return;
    const refresh = () => {
      if (document.visibilityState !== "visible" || chatBusy || continuityBusy || switchingSession) return;
      void refreshAuthoritative();
    };
    const timer = continuityEnabled ? window.setInterval(refresh, 15_000) : null;
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      if (timer !== null) window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [continuityReady, continuityEnabled, chatBusy, continuityBusy, switchingSession, refreshAuthoritative]);

  const reconcileSelection = useCallback(async () => {
    selectionEpochRef.current += 1;
    selectionMutationRef.current = true;
    setSwitchingSession(true);
    try {
      await refreshAuthoritative(true);
    } finally {
      selectionMutationRef.current = false;
      setSwitchingSession(false);
    }
  }, [refreshAuthoritative]);
  const handleSelectionStale = useCallback(() => reconcileSelection(), [reconcileSelection]);

  const changeSessionKey = useCallback(
    async (key: string, alreadySaved = false) => {
      selectionEpochRef.current += 1;
      setSessionKey(key);
      if (continuityEnabled) {
        if (alreadySaved) return;
        selectionMutationRef.current = true;
        setSwitchingSession(true);
        try {
          const state = await setPartnerWebContinuity(partnerId, {
            enabled: true,
            session_key: key,
          });
          if (state.session_key && state.session_key !== key) setSessionKey(state.session_key);
        } catch (error) {
          setToast(error instanceof Error ? error.message : t("Action failed"));
          await reconcileSelection();
        } finally {
          selectionMutationRef.current = false;
          setSwitchingSession(false);
        }
      } else {
        if (accountId) persistPartnerSessionKey(partnerId, key, accountId);
        setLocalSessionKey(key);
      }
    },
    [partnerId, continuityEnabled, accountId, reconcileSelection, t],
  );

  const toggleContinuity = useCallback(async () => {
    if (!continuityReady || continuityBusy || switchingSession || runtimeContinuityError || chatBusy || !sessionKey) return;
    selectionEpochRef.current += 1;
    selectionMutationRef.current = true;
    setContinuityBusy(true);
    try {
      if (continuityEnabled) {
        await setPartnerWebContinuity(partnerId, {
          enabled: false,
          session_key: null,
        });
        const localKey = freshPartnerSessionKey();
        if (accountId) persistPartnerSessionKey(partnerId, localKey, accountId);
        setLocalSessionKey(localKey);
        setSessionKey(localKey);
        setContinuityEnabled(false);
      } else {
        await setPartnerWebContinuity(partnerId, {
          enabled: true,
          session_key: sessionKey,
        });
        setContinuityEnabled(true);
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : t("Action failed"));
      await refreshAuthoritative(true);
    } finally {
      selectionMutationRef.current = false;
      setContinuityBusy(false);
    }
  }, [
    accountId,
    chatBusy,
    continuityBusy,
    continuityEnabled,
    continuityReady,
    runtimeContinuityError,
    switchingSession,
    partnerId,
    refreshAuthoritative,
    sessionKey,
    t,
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const exportMessages = useMemo<ExportableMessage[]>(() => {
    if (activeTab === "chat") return chatMessages;
    if (activeTab === "archive") return archiveMessages;
    return [];
  }, [activeTab, chatMessages, archiveMessages]);

  const canExport = exportMessages.length > 0;

  const exportTitle = useMemo(() => {
    const firstUser = exportMessages
      .find((msg) => msg.role === "user")
      ?.content.trim();
    return firstUser?.slice(0, 80) || partner?.name || "Conversation";
  }, [exportMessages, partner?.name]);

  const savePayload = useMemo<NotebookSavePayload | null>(() => {
    if (!partner || !canExport) return null;
    return {
      recordType: "tutorbot",
      title: exportTitle,
      // The transcript / userQuery are rebuilt inside the modal from the
      // user's selected subset; these are just fallbacks.
      userQuery: "",
      output: "",
      metadata: {
        source: "partner",
        partner_id: partnerId,
        partner_name: partner.name,
      },
    };
  }, [partner, canExport, exportTitle, partnerId]);

  const saveMessages = useMemo<NotebookSaveMessage[]>(
    () =>
      exportMessages
        .filter(
          (msg) =>
            msg.role === "user" ||
            msg.role === "assistant" ||
            msg.role === "system",
        )
        .map((msg) => ({
          role: msg.role as NotebookSaveMessage["role"],
          content: msg.content,
        })),
    [exportMessages],
  );

  const handleDownload = useCallback(() => {
    if (!exportMessages.length) return;
    downloadChatMarkdown(exportMessages, { title: exportTitle });
  }, [exportMessages, exportTitle]);

  const handleArchiveConversation = useCallback(async () => {
    if (!sessionKey || chatMessages.length === 0 || archiveBusy) return;
    setArchiveBusy(true);
    try {
      const result = await archivePartnerSession(partnerId, sessionKey);
      setChatMessages([]);
      if (continuityEnabled) {
        if (result.active_session_key) changeSessionKey(result.active_session_key, true);
        else await reconcileSelection();
      } else {
        changeSessionKey(freshPartnerSessionKey());
      }
      setToast(t("Started a new conversation — the previous one is in History."));
    } catch (error) {
      setToast(error instanceof Error ? error.message : t("Action failed"));
    } finally {
      setArchiveBusy(false);
    }
  }, [
    archiveBusy,
    changeSessionKey,
    chatMessages.length,
    continuityEnabled,
    partnerId,
    reconcileSelection,
    sessionKey,
    t,
  ]);

  const openPastSession = useCallback(
    (key: string, activeKey: string | null, didCallResume: boolean) => {
      if (continuityEnabled && didCallResume) {
        if (activeKey) void changeSessionKey(activeKey, true);
        else void reconcileSelection();
      } else {
        void changeSessionKey(key);
      }
      setTab("chat");
    },
    [changeSessionKey, continuityEnabled, reconcileSelection],
  );

  const load = useCallback(async () => {
    try {
      setPartner(await getPartner(partnerId));
    } catch {
      setPartner(null);
    } finally {
      setLoading(false);
    }
  }, [partnerId]);
  const handleRuntimeReady = useCallback(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleRunning = async () => {
    if (!partner) return;
    setLifecycleBusy(true);
    try {
      if (partner.running) {
        await stopPartner(partnerId);
        setToast(t("Partner stopped"));
      } else {
        await startPartner(partnerId);
        setToast(t("Partner started"));
      }
      await load();
      notifyPartnersChanged();
    } catch (e) {
      setToast(e instanceof Error ? e.message : t("Action failed"));
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleDestroy = async () => {
    if (
      !window.confirm(
        t(
          "Delete this partner and ALL its data (workspace, sessions, channels)? This cannot be undone.",
        ),
      )
    )
      return;
    try {
      await destroyPartner(partnerId);
      notifyPartnersChanged();
      router.push("/partners");
    } catch (e) {
      setToast(e instanceof Error ? e.message : t("Delete failed"));
    }
  };

  if (loading || auth.loading || (!continuityReady && !continuityError)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <p className="text-[14px] text-[var(--muted-foreground)]">
          {t("Partner not found")}
        </p>
        <Link
          href="/partners"
          className="text-[13px] text-[var(--primary)] hover:underline"
        >
          {t("Back to Partners")}
        </Link>
      </div>
    );
  }

  if (continuityError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-[13px]">
        <p className="text-[var(--muted-foreground)]">{t("Could not load browser sync state")}</p>
        <button
          type="button"
          onClick={() => {
            if (!accountId) window.location.reload();
            else setContinuityRetry((value) => value + 1);
          }}
          className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[var(--foreground)] hover:bg-[var(--secondary)]"
        >
          {t("Retry")}
        </button>
      </div>
    );
  }

  const tabs: { key: Tab; label: string; icon: typeof MessageCircle }[] = [
    { key: "chat", label: t("Chat"), icon: MessageCircle },
    ...(canManage
      ? ([
          { key: "configure", label: t("Configure"), icon: Settings2 },
          { key: "channels", label: t("Channels"), icon: Radio },
        ] as const)
      : []),
    { key: "archive", label: t("History"), icon: Archive },
  ];

  const iconButton =
    "rounded-full p-2 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40";
  const textButton =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40";
  // Opening a stopped partner no longer starts it: the chat waits behind this
  // notice until its owner presses Start. A partner shared with you cannot be
  // started by you, so it keeps starting on demand when you talk to it.
  const pausedNotice =
    canManage && !partner.running ? (
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[var(--border)] bg-[var(--warning-surface)] px-3.5 py-2.5 text-[13px] text-[var(--warning-foreground)]"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1">
          {t("{{name}} is stopped. Start it to chat — earlier conversations are kept.", {
            name: partner.name,
          })}
        </span>
        <button
          type="button"
          onClick={() => void toggleRunning()}
          disabled={lifecycleBusy}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {lifecycleBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          {t("Start")}
        </button>
      </div>
    ) : undefined;

  const exportButtons = (
    <>
      <Tooltip label={t("Save to Notebook")}>
        <button
          type="button"
          onClick={() => setShowSaveModal(true)}
          disabled={!canExport}
          aria-label={t("Save to Notebook")}
          className={iconButton}
        >
          <BookmarkPlus className="h-4 w-4" />
        </button>
      </Tooltip>
      <Tooltip label={t("Download chat history as Markdown")}>
        <button
          type="button"
          onClick={handleDownload}
          disabled={!canExport}
          aria-label={t("Download Markdown")}
          className={iconButton}
        >
          <Download className="h-4 w-4" />
        </button>
      </Tooltip>
    </>
  );

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* Header: identity, the page's segmented tabs, run control. */}
      <div className="flex min-h-[64px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--border)] px-4 py-3 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link
            href="/partners"
            aria-label={t("Back to Partners")}
            className={`${iconButton} lg:hidden`}
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <PartnerAvatar
            name={partner.name}
            emoji={partner.emoji}
            color={partner.color}
            image={partner.avatar}
            size={40}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-serif text-[22px] font-bold leading-tight text-[var(--foreground)]">
                {partner.name}
              </h1>
              {!canManage ? (
                <span className="shrink-0 rounded-full border border-[var(--border)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
                  {t("Shared with you")}
                </span>
              ) : null}
            </div>
            {partner.description ? (
              <p className="truncate text-[13px] text-[var(--muted-foreground)]">
                {partner.description}
              </p>
            ) : (
              <PartnerStatus running={partner.running} />
            )}
          </div>
        </div>

        <nav role="tablist" aria-label={partner.name} className={`flex justify-self-center ${SEGMENT_TRACK_CLASS} order-last w-full justify-center md:order-none md:w-auto`}>
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setTab(key)}
              className={`${segmentTabClass(activeTab === key)} inline-flex items-center gap-1.5`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
          <Tooltip label={t("Link a chat account")}>
            <button
              type="button"
              onClick={() => setShowLinkModal(true)}
              aria-label={t("Link a chat account")}
              className={iconButton}
            >
              <Link2 className="h-4 w-4" />
            </button>
          </Tooltip>
          {!canManage ? (
            <Link
              href={`/partners/new?from=${encodeURIComponent(partnerId)}`}
              className={`${pageActionClass("secondary")} ml-1`}
            >
              <Copy className="h-3.5 w-3.5" />
              {t("Make my own copy")}
            </Link>
          ) : null}
          {canManage ? (
            <>
              <Tooltip label={t("Delete partner")}>
                <button
                  type="button"
                  onClick={() => void handleDestroy()}
                  aria-label={t("Delete partner")}
                  className={`${iconButton} hover:text-[var(--destructive)]`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Tooltip>
              <button
                type="button"
                onClick={() => void toggleRunning()}
                disabled={lifecycleBusy}
                aria-label={partner.running ? t("Stop") : t("Start")}
                className={`${pageActionClass(partner.running ? "secondary" : "primary")} ml-1`}
              >
                {lifecycleBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : partner.running ? (
                  <Square className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {partner.running ? t("Stop") : t("Start")}
              </button>
            </>
          ) : null}
        </div>
      </div>

      <PartnerSessionHistory
        open={showHistory}
        partnerId={partnerId}
        currentKey={sessionKey}
        onClose={() => setShowHistory(false)}
        onOpenSession={openPastSession}
        onShowAll={() => setTab("archive")}
      />

      {showLinkModal ? (
        <PartnerLinkModal
          partnerId={partnerId}
          partnerName={partner.name}
          onClose={() => setShowLinkModal(false)}
        />
      ) : null}

      {runtimeContinuityError ? (
        <div className="flex items-center justify-center gap-2 border-b border-[var(--border)] px-4 py-2 text-[12px] text-[var(--muted-foreground)]">
          {t("Could not load browser sync state")}
          <button
            type="button"
            onClick={() => void reconcileSelection()}
            className="rounded-md border border-[var(--border)] px-2 py-1 text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            {t("Retry")}
          </button>
        </div>
      ) : null}

      {/* Body. Chat stays mounted (hidden off-tab) so an in-progress turn —
          its WebSocket and live trace — survives switching to another tab. */}
      <div className="min-h-0 flex-1">
        <div className={activeTab === "chat" ? "flex h-full min-h-0 gap-4 p-3 md:p-4" : "hidden"}>
          <section
            aria-label={t("Chat")}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--card)]"
          >
            <div className="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--border)] px-4 py-2">
              <Tooltip label={t("Share this conversation across browsers")}>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--muted-foreground)]">
                  <input
                    type="checkbox"
                    aria-label={t("Sync browsers")}
                    checked={continuityEnabled}
                    disabled={continuityBusy || switchingSession || runtimeContinuityError || chatBusy}
                    onChange={() => void toggleContinuity()}
                    className="h-3.5 w-3.5 accent-[var(--primary)]"
                  />
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">{t("Sync browsers")}</span>
                </label>
              </Tooltip>
              <div className="ml-auto flex items-center gap-1">
                <Tooltip label={t("Archive this conversation and start a new one")}>
                  <button
                    type="button"
                    onClick={() => void handleArchiveConversation()}
                    disabled={!chatMessages.length || archiveBusy || switchingSession || chatBusy}
                    className={textButton}
                  >
                    {archiveBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {t("New chat")}
                  </button>
                </Tooltip>
                <button
                  type="button"
                  onClick={() => setShowHistory(true)}
                  disabled={switchingSession || chatBusy}
                  className={textButton}
                >
                  <HistoryIcon className="h-3.5 w-3.5" />
                  {t("History")}
                </button>
                <span aria-hidden className="mx-1 h-4 w-px bg-[var(--border)]" />
                {exportButtons}
              </div>
            </div>
            <div className="min-h-0 flex-1 px-4">
              <PartnerChat
                partnerId={partnerId}
                partnerName={partner.name}
                emoji={partner.emoji}
                color={partner.color}
                avatar={partner.avatar}
                sessionKey={sessionKey}
                onSessionKeyChange={changeSessionKey}
                onToast={setToast}
                onMessagesChange={setChatMessages}
                onRuntimeReady={handleRuntimeReady}
                onBusyChange={setChatBusy}
                switchingSession={switchingSession || continuityBusy || archiveBusy || runtimeContinuityError}
                sharedAcrossBrowsers={continuityEnabled}
                onSelectionStale={handleSelectionStale}
                pausedNotice={pausedNotice}
              />
            </div>
          </section>
          <PartnerSummaryCard
            partner={partner}
            onConfigure={canManage ? () => setTab("configure") : undefined}
          />
        </div>
        {activeTab === "archive" ? (
          <div className="flex h-full min-h-0 flex-col p-3 md:p-4">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--card)]">
              <div className="flex items-center justify-end gap-0.5 border-b border-[var(--border)] px-4 py-2">
                {exportButtons}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden p-4">
                <PartnerArchives
                  partnerId={partnerId}
                  onToast={setToast}
                  onMessagesChange={setArchiveMessages}
                  onDeleted={(deletedKey, activeKey) => {
                    if (continuityEnabled) {
                      if (activeKey) changeSessionKey(activeKey, true);
                      else if (deletedKey === sessionKey) void reconcileSelection();
                    } else if (deletedKey === sessionKey) {
                      changeSessionKey(freshPartnerSessionKey());
                    }
                  }}
                  onResume={openPastSession}
                />
              </div>
            </div>
          </div>
        ) : activeTab === "configure" ? (
          <div className="h-full overflow-y-auto">
            <div className="mx-auto max-w-4xl px-4 py-5 md:px-6">
              <PartnerConfigure
                partner={partner}
                onToast={setToast}
                onUpdated={() => {
                  void load();
                  notifyPartnersChanged();
                }}
              />
            </div>
          </div>
        ) : activeTab === "channels" ? (
          <div className="h-full overflow-y-auto">
            <div className="mx-auto max-w-4xl px-4 py-5 md:px-6">
              <PartnerChannels partnerId={partnerId} onToast={setToast} />
            </div>
          </div>
        ) : null}
      </div>

      <SaveToNotebookModal
        open={showSaveModal}
        payload={savePayload}
        messages={saveMessages}
        onClose={() => setShowSaveModal(false)}
        onSaved={() => {
          setShowSaveModal(false);
          setToast(t("Saved to notebook."));
        }}
      />

      {toast && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[var(--foreground)] px-3.5 py-2 text-[12.5px] text-[var(--background)] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function PartnerDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
        </div>
      }
    >
      <PartnerDetail />
    </Suspense>
  );
}
