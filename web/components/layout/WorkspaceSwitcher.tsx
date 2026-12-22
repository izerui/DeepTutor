"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Check, ChevronDown, Folder } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useChatWorkspaces } from "@/hooks/useChatWorkspaces";
import { activeWorkspaceId, selectWorkspace } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { usePopover } from "./shell-state";

function subscribeToHistory(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

/**
 * The study space everything below the brand is scoped to. Hidden while the
 * learner has only the default space: a switch with one option is noise.
 */
export function WorkspaceSwitcher({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { workspaces } = useChatWorkspaces();
  const { open, setOpen, box } = usePopover(pathname);
  // The active space lives in the URL (?dt_workspace=); read per render so the label follows navigation.
  const workspaceId = useSyncExternalStore(subscribeToHistory, activeWorkspaceId, () => "");
  const live = workspaces.filter((row) => !row.archived);
  if (live.length === 0) return null;
  const current = live.find((row) => row.workspace_id === workspaceId);
  const label = current?.display_name || (t("Default workspace") as string);
  const rows = [{ workspace_id: "", display_name: t("Default workspace") as string }, ...live];

  const trigger = (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label={`${t("Workspace")}: ${label}`}
      onClick={() => setOpen((value) => !value)}
      className={compact
        ? "flex h-10 w-10 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
        : "flex h-10 w-full items-center gap-2.5 rounded-sm border border-[var(--border-soft)] bg-[var(--card)] px-3 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-hover)]"}
    >
      <Folder size={16} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
      {compact ? null : (
        <>
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          <ChevronDown size={14} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
        </>
      )}
    </button>
  );

  return (
    <div ref={box} className="relative">
      {compact ? <Tooltip label={label} side="right">{trigger}</Tooltip> : trigger}
      {open ? (
        <div
          role="menu"
          className={`absolute z-50 mt-2 flex w-64 flex-col gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--popover)] p-2 shadow-[var(--shadow-raised)] ${compact ? "left-full top-0 ml-2 mt-0" : "left-0 top-full"}`}
        >
          {rows.map((row) => {
            const selected = row.workspace_id === workspaceId;
            return (
              <button
                key={row.workspace_id || "default"}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setOpen(false);
                  if (!selected) void selectWorkspace(row.workspace_id, pathname);
                }}
                className={`flex min-h-9 items-center gap-2 rounded-sm px-3 text-left text-[14px] transition-colors ${
                  selected ? "bg-[var(--action-surface)] font-semibold text-[var(--action)]" : "hover:bg-[var(--surface-hover)]"
                }`}
              >
                <Folder size={15} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{row.display_name}</span>
                {selected ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
