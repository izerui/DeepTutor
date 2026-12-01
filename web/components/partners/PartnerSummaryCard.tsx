"use client";

/**
 * Right-hand summary beside a partner's chat: who it is and how it is set up,
 * at a glance. Read-only — "Configure" opens the tab where things change.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Copy, Cpu, FolderOpen, MessageSquare, Pencil, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getPartnerAssets,
  getPartnerWorkspaces,
  getSoulSources,
  type PartnerAssets,
  type PartnerInfo,
} from "@/lib/partners-api";
import { workspaceLabel } from "@/lib/workspaces-api";
import PartnerAvatar from "@/components/partners/PartnerAvatar";
import ChannelIcon from "@/components/partners/ChannelIcon";
import { pageActionClass } from "@/components/layout/FeaturePage";

const NON_CHANNEL_KEYS = new Set([
  "send_progress",
  "send_tool_hints",
  "sendProgress",
  "sendToolHints",
]);

function enabledChannels(partner: PartnerInfo): string[] {
  if (Array.isArray(partner.channels)) {
    return partner.channels.filter((name) => !NON_CHANNEL_KEYS.has(name));
  }
  return Object.entries(partner.channels ?? {})
    .filter(([name, cfg]) => {
      if (NON_CHANNEL_KEYS.has(name)) return false;
      return !!cfg && typeof cfg === "object" && (cfg as Record<string, unknown>).enabled === true;
    })
    .map(([name]) => name);
}

/** Where the partner's soul came from, as a short label for the summary tag. */
function useSoulLabel(partner: PartnerInfo, enabled: boolean): string {
  const { t } = useTranslation();
  const origin = partner.soul_origin ?? {};
  const [libraryName, setLibraryName] = useState("");
  useEffect(() => {
    if (!enabled || origin.type !== "library" || !origin.id) return;
    let cancelled = false;
    getSoulSources()
      .then((sources) => {
        const entry = sources.library.find((soul) => soul.id === origin.id);
        if (!cancelled) setLibraryName(entry?.name ?? "");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled, origin.type, origin.id]);
  switch (origin.type) {
    case "library":
      return libraryName || origin.id || t("Soul library");
    case "persona":
      return origin.id || t("Persona");
    case "custom":
      return t("Written by you");
    case "tutorbot":
      return t("Imported");
    default:
      return t("Default soul");
  }
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Cpu;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 border-b border-[var(--border)] py-3.5 last:border-b-0">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--secondary)] text-[var(--muted-foreground)]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-[var(--muted-foreground)]">{label}</div>
        <div className="mt-0.5 break-words text-[14px] leading-relaxed text-[var(--foreground)]">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function PartnerSummaryCard({
  partner,
  onConfigure,
}: {
  partner: PartnerInfo;
  /** Absent for a partner shared with you: its setup is its owner's. */
  onConfigure?: () => void;
}) {
  const { t } = useTranslation();
  const canManage = partner.can_manage !== false;
  const [assets, setAssets] = useState<PartnerAssets | null>(null);
  // The looked-up name, keyed by the id it belongs to so a stale answer
  // reads as "still loading" rather than as the wrong workspace.
  const [resolvedWorkspace, setResolvedWorkspace] = useState<{ id: string; name: string } | null>(null);
  const soulLabel = useSoulLabel(partner, canManage);
  const workspaceId = partner.workspace_id ?? "";
  const { i18n } = useTranslation();
  const zh = i18n.language.startsWith("zh");
  const workspaceName = resolvedWorkspace?.id === workspaceId ? resolvedWorkspace.name : null;

  useEffect(() => {
    if (!canManage || !workspaceId) return;
    let cancelled = false;
    getPartnerWorkspaces(partner.partner_id)
      .then((rows) => {
        const row = rows.find((item) => item.workspace_id === workspaceId);
        if (!cancelled) {
          setResolvedWorkspace({ id: workspaceId, name: row ? workspaceLabel(row, zh, t) : "" });
        }
      })
      .catch(() => {
        if (!cancelled) setResolvedWorkspace({ id: workspaceId, name: "" });
      });
    return () => {
      cancelled = true;
    };
  }, [canManage, partner.partner_id, t, workspaceId, zh]);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    getPartnerAssets(partner.partner_id)
      .then((value) => {
        if (!cancelled) setAssets(value);
      })
      .catch(() => {
        if (!cancelled) setAssets(null);
      });
    return () => {
      cancelled = true;
    };
  }, [canManage, partner.partner_id]);

  const channels = enabledChannels(partner);
  const tools = [...(partner.builtin_tools ?? partner.enabled_tools ?? []), ...(partner.mcp_tools ?? [])];
  const model = partner.model || partner.llm_selection?.model_id || "";
  const backup = partner.backup_llm_selection?.model_id || "";
  const muted = "text-[var(--muted-foreground)]";

  return (
    <aside
      aria-label={t("Configure")}
      className="hidden w-[300px] shrink-0 overflow-y-auto rounded-[18px] border border-[var(--border)] bg-[var(--card)] px-5 py-5 xl:block"
    >
      <PartnerAvatar
        name={partner.name}
        emoji={partner.emoji}
        color={partner.color}
        image={partner.avatar}
        size={56}
      />
      <div className="mt-3 font-serif text-[22px] font-bold leading-tight text-[var(--foreground)]">
        {partner.name}
      </div>
      {partner.description ? (
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {partner.description}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[12px] ${
            partner.running
              ? "bg-[var(--success-surface)] text-[var(--success-foreground)]"
              : "bg-[var(--secondary)] text-[var(--muted-foreground)]"
          }`}
        >
          {partner.running ? t("Running") : t("Stopped")}
        </span>
        {canManage ? (
          <span className="max-w-full truncate rounded-full border border-[var(--border)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
            {t("Soul: {{name}}", { name: soulLabel })}
          </span>
        ) : (
          <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[12px] text-[var(--muted-foreground)]">
            {t("Shared with you")}
          </span>
        )}
      </div>

      {canManage ? (
        <div className="mt-4 border-t border-[var(--border)]">
          <Row icon={Cpu} label={t("Model")}>
            {model || <span className={muted}>{t("System default")}</span>}
            {backup ? (
              <div className="text-[12px] text-[var(--muted-foreground)]">
                {t("Backup model")}: {backup}
              </div>
            ) : null}
          </Row>
          <Row icon={Wrench} label={t("Tools")}>
            {tools.length > 0 ? tools.join(", ") : <span className={muted}>—</span>}
          </Row>
          <Row icon={BookOpen} label={t("Library")}>
            {assets && assets.knowledge_bases.length + assets.notebooks.length > 0 ? (
              <ul className="space-y-0.5">
                {assets.knowledge_bases.map((kb) => (
                  <li key={kb.ref ?? kb.name} className="truncate">{kb.name}</li>
                ))}
                {assets.notebooks.map((notebook) => (
                  <li key={notebook.id} className="truncate">{notebook.name}</li>
                ))}
              </ul>
            ) : (
              <span className={muted}>—</span>
            )}
          </Row>
          <Row icon={FolderOpen} label={t("Workspace")}>
            {workspaceId ? (
              workspaceName === null ? (
                <span className={muted}>…</span>
              ) : (
                workspaceName || <span className={muted}>{t("Assigned workspace unavailable")}</span>
              )
            ) : (
              t("Partner private workspace")
            )}
          </Row>
          <Row icon={MessageSquare} label={t("Channels")}>
            {channels.length > 0 ? (
              <span className="flex flex-wrap gap-1.5">
                {channels.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[12px]"
                  >
                    <ChannelIcon name={name} size={12} />
                    {name}
                  </span>
                ))}
              </span>
            ) : (
              <span className={muted}>{t("No channels connected")}</span>
            )}
          </Row>
        </div>
      ) : null}

      {!canManage ? (
        <>
          <p className="mt-4 border-t border-[var(--border)] pt-4 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {t("Its setup belongs to its owner. Make your own copy to change it.")}
          </p>
          <Link
            href={`/partners/new?from=${encodeURIComponent(partner.partner_id)}`}
            className={`${pageActionClass("secondary")} mt-3`}
          >
            <Copy className="h-3.5 w-3.5" />
            {t("Make my own copy")}
          </Link>
        </>
      ) : null}

      {onConfigure ? (
        <button
          type="button"
          onClick={onConfigure}
          className={`${pageActionClass("secondary")} mt-4`}
        >
          <Pencil className="h-3.5 w-3.5" />
          {t("Configure")}
        </button>
      ) : null}
    </aside>
  );
}
