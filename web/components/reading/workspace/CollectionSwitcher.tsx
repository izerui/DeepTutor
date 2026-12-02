"use client";

import Link from "next/link";
import { ChevronDown, FolderOpen, Library, Loader2, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { FolderGlyph } from "@/components/reading/library/FolderGlyph";
import {
  READING_HOME,
  readingCollectionRoute,
  readingFolderRoute,
} from "@/lib/learning-routes";
import { scopedUrl } from "@/lib/workspace-scope";
import {
  listReadingWorkspaces,
  type ReadingWorkspace,
} from "@/lib/reading-workspace-api";

/**
 * The collection's name as a switch: open it to jump to another collection's
 * reading room, rename this one, or step back to its folder or the library.
 *
 * The list is fetched when the menu opens, not with the page — most visits
 * never open it, and a stale list is worse than a short spinner.
 */
export function CollectionSwitcher({
  workspace,
  onRename,
}: {
  workspace: Pick<ReadingWorkspace, "workspace_id" | "title" | "color" | "tabs">;
  onRename: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<ReadingWorkspace[] | null>(null);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void listReadingWorkspaces()
      .then((list) => {
        if (!cancelled) setRows(list);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const rowClass =
    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] text-[var(--foreground)] transition hover:bg-[var(--muted)]";

  return (
    <div ref={rootRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => {
          setFailed(false);
          setOpen((current) => !current);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("Switch collection")}: ${workspace.title}`}
        className="flex max-w-full items-center gap-1.5 rounded-full px-1.5 py-1 text-[13.5px] font-medium text-[var(--foreground)] transition hover:bg-[var(--muted)]"
      >
        <FolderGlyph color={workspace.color} files={workspace.tabs?.length ?? 0} size={18} />
        <span className="min-w-0 truncate">{workspace.title}</span>
        <ChevronDown size={13} className="shrink-0 text-[var(--muted-foreground)]" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t("Switch collection")}
          className="absolute left-0 top-full z-50 mt-1.5 w-[280px] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,.14)]"
        >
          <p className="px-2.5 pb-1 pt-1.5 text-[12px] font-medium text-[var(--muted-foreground)]">
            {t("Collections")}
          </p>
          <div className="max-h-[300px] overflow-y-auto">
            {rows === null && !failed ? (
              <p className="flex items-center gap-2 px-2.5 py-2 text-[13px] text-[var(--muted-foreground)]">
                <Loader2 size={13} className="animate-spin" />
                {t("Loading…")}
              </p>
            ) : failed ? (
              <p className="px-2.5 py-2 text-[13px] text-[var(--muted-foreground)]">
                {t("Collections could not be loaded.")}
              </p>
            ) : (
              (rows ?? []).map((row) => {
                const current = row.workspace_id === workspace.workspace_id;
                return (
                  <Link
                    key={row.workspace_id}
                    role="menuitem"
                    href={readingCollectionRoute(row.workspace_id)}
                    aria-current={current ? "true" : undefined}
                    onClick={() => setOpen(false)}
                    className={`${rowClass} ${current ? "bg-[var(--accent)]" : ""}`}
                  >
                    <FolderGlyph color={row.color} files={row.tabs?.length ?? 0} size={20} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{row.title}</span>
                      <span className="block text-[12px] text-[var(--muted-foreground)]">
                        {t("{{count}} materials", { count: row.tabs?.length ?? 0 })}
                      </span>
                    </span>
                    {current && (
                      <span className="shrink-0 rounded-full bg-[var(--success-surface)] px-2 py-0.5 text-[12px] text-[var(--success-foreground)]">
                        {t("Current")}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
          <div className="mt-1 border-t border-[var(--border)] pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRename();
              }}
              className={rowClass}
            >
              <Pencil size={14} className="text-[var(--muted-foreground)]" />
              {t("Rename collection")}
            </button>
            <Link
              role="menuitem"
              href={readingFolderRoute(workspace.workspace_id)}
              className={rowClass}
            >
              <FolderOpen size={14} className="text-[var(--muted-foreground)]" />
              {t("Back to folder")}
            </Link>
            <Link role="menuitem" href={scopedUrl(READING_HOME)} className={rowClass}>
              <Library size={14} className="text-[var(--muted-foreground)]" />
              {t("Back to library")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
