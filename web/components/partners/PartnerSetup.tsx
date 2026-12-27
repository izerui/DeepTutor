"use client";

/**
 * How a partner is set up, at a glance: beside its chat and in the list's
 * detail. Read-only — "Change" opens the tab where each part is changed.
 */

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Copy, Database, NotebookText } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getPartnerAssets,
  getPartnerWorkspaces,
  getSoulSources,
  type PartnerAssets,
  type PartnerInfo,
} from "@/lib/partners-api";
import { workspaceLabel } from "@/lib/workspaces-api";
import ChannelIcon from "@/components/partners/ChannelIcon";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { DetailSection } from "@/shared/ui/ListDetail";

const NON_CHANNEL_KEYS = new Set([
  "send_progress",
  "send_tool_hints",
  "sendProgress",
  "sendToolHints",
]);

export function enabledChannels(partner: PartnerInfo): string[] {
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
export function useSoulLabel(partner: PartnerInfo, enabled: boolean): string {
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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-[var(--muted-foreground)]">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

export default function PartnerSetup({ partner, onChange }: {
  partner: PartnerInfo;
  /** On the partner's own page: opens the tab in place. Elsewhere "Change" is a link to it. */
  onChange?: (tab: "configure" | "channels") => void;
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
  const none = <span className="text-[var(--muted-foreground)]">—</span>;
  const page = `/partners/${encodeURIComponent(partner.partner_id)}`;
  const change = (tab: "configure" | "channels") => onChange
    ? <button type="button" className="dt-link" onClick={() => onChange(tab)}>{t("Change")}</button>
    : <Link href={`${page}?tab=${tab}`} className="dt-link">{t("Change")}</Link>;

  if (!canManage) {
    return (
      <DetailSection title={t("Shared with you")}>
        <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">{t("Its setup belongs to its owner. Make your own copy to change it.")}</p>
        <Link href={`/partners/new?from=${encodeURIComponent(partner.partner_id)}`} className={`${pageActionClass("secondary")} mt-3`}>
          <Copy size={14} aria-hidden="true" />
          {t("Make my own copy")}
        </Link>
      </DetailSection>
    );
  }
  return (
    <>
      <DetailSection title={t("How it teaches")} note={change("configure")}>
        <dl className={LIST}>
          <Row label={t("Soul")}>{soulLabel}</Row>
          <Row label={t("Model")}>{model || t("System default")}</Row>
          <Row label={t("Backup model")}>{backup || none}</Row>
        </dl>
        <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">{t("If the model fails or takes too long, the backup answers and the conversation goes on.")}</p>
      </DetailSection>
      <DetailSection title={t("What it can do")} note={change("configure")}>
        {tools.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {tools.map((tool) => <li key={tool} className="rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px]">{tool}</li>)}
          </ul>
        ) : (
          // Nothing chosen (null) means every built-in tool; an empty list means none.
          <p className="text-[13px] text-[var(--muted-foreground)]">{partner.builtin_tools == null && partner.enabled_tools == null ? t("All the usual tools are on.") : t("Only talking: no tool is on.")}</p>
        )}
      </DetailSection>
      <DetailSection title={t("What it looks things up in")} note={change("configure")}>
        {assets && assets.knowledge_bases.length + assets.notebooks.length > 0 ? (
          <ul className="space-y-1.5 text-[13px]">
            {assets.knowledge_bases.map((kb) => <li key={kb.ref ?? kb.name} className="flex items-center gap-2"><Database size={14} aria-hidden="true" className="shrink-0 text-[var(--muted-foreground)]" /><span className="truncate">{kb.name}</span></li>)}
            {assets.notebooks.map((notebook) => <li key={notebook.id} className="flex items-center gap-2"><NotebookText size={14} aria-hidden="true" className="shrink-0 text-[var(--muted-foreground)]" /><span className="truncate">{notebook.name}</span></li>)}
          </ul>
        ) : <p className="text-[13px] text-[var(--muted-foreground)]">{t("Nothing yet; it answers from what it knows itself.")}</p>}
        <dl className={`${LIST} mt-3`}>
          <Row label={t("Workspace")}>
            {workspaceId ? (workspaceName === null ? "…" : workspaceName || t("Assigned workspace unavailable")) : t("Partner private workspace")}
          </Row>
        </dl>
      </DetailSection>
      <DetailSection title={t("Where to find it")} note={change("channels")}>
        <ul className="flex flex-wrap gap-1.5">
          <li className="rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px]">{t("This site")}</li>
          {channels.map((name) => (
            <li key={name} className="inline-flex items-center gap-1 rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px]"><ChannelIcon name={name} size={12} />{name}</li>
          ))}
        </ul>
      </DetailSection>
    </>
  );
}

const LIST = "grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-[13px]";
