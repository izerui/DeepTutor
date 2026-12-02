"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEventHandler } from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/shared/ui/Tooltip";

import {
  fetchAppUpdateStatus,
  subscribeAppUpdateStatus,
  type AppUpdateStatus,
} from "@/lib/app-update";

interface VersionBadgeProps {
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
  /** Show the status text next to the dot (menus); the rail shows only the dot. */
  withLabel?: boolean;
}

export function VersionBadge({ onNavigate, withLabel = false }: VersionBadgeProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<AppUpdateStatus | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const unsubscribe = subscribeAppUpdateStatus((signal) => {
      if (!active) return;
      if (signal.status) setStatus(signal.status);
      setError(signal.error);
    });

    void fetchAppUpdateStatus(controller.signal).catch((cause) => {
      if (!active || controller.signal.aborted) return;
      setError(
        cause instanceof Error ? cause.message : "Unable to check for updates",
      );
    });

    return () => {
      active = false;
      controller.abort();
      unsubscribe();
    };
  }, []);


  const state = error
    ? { dot: "bg-destructive", label: t("Status check failed") }
    : status?.update_available
      ? { dot: "bg-warning", label: t("Update available") }
      : status?.release
        ? {
            dot: "bg-[color-mix(in_srgb,var(--muted-foreground)_35%,transparent)]",
            label: t("Up to date"),
          }
        : status && !status.check_enabled
          ? {
              dot: "bg-[color-mix(in_srgb,var(--muted-foreground)_35%,transparent)]",
              label: t("Version checks are disabled."),
            }
          : {
              dot: "bg-[color-mix(in_srgb,var(--muted-foreground)_35%,transparent)]",
              label: status ? t("Not checked yet") : t("Checking..."),
            };

  if (withLabel) {
    return (
      <Link
        href="/settings/about"
        prefetch={false}
        onClick={onNavigate}
        className="flex min-h-8 items-center gap-2 rounded-xs px-2.5 py-1.5 text-[12.5px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
      >
        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${state.dot}`} />
        <span className="min-w-0 truncate">
          {status?.current_version ? `v${status.current_version} · ` : ""}
          {state.label}
        </span>
      </Link>
    );
  }

  return (
    <Tooltip label={state.label as string} side="right">
      <Link
        href="/settings/about"
        prefetch={false}
        onClick={onNavigate}
        aria-label={state.label as string}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-background/50 hover:text-[var(--foreground)]"
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full transition-colors ${state.dot}`}
        />
      </Link>
    </Tooltip>
  );
}
