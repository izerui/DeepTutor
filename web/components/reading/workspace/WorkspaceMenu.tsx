"use client";

import { MoreHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type WorkspaceMenuHost,
  type WorkspaceMenuItem,
  type WorkspaceMenuSection,
} from "@/components/reading/workspace-menu-context";
import { MenuItem } from "./WorkspaceChrome";
import Tooltip from "@/shared/ui/Tooltip";

export type WorkspaceMenuSections = Partial<
  Record<WorkspaceMenuSection, WorkspaceMenuItem[]>
>;

/**
 * The collector behind the workspace's single ⋯.
 *
 * The reader and the companion hand their ⋯ items up through the host, so
 * the page has one ⋯ instead of three a hand's width apart.
 */
export function useWorkspaceMenuHost(): {
  host: WorkspaceMenuHost;
  sections: WorkspaceMenuSections;
} {
  const [sections, setSections] = useState<WorkspaceMenuSections>({});
  const host = useMemo<WorkspaceMenuHost>(
    () => ({
      register: (section, items) =>
        setSections((current) =>
          current[section] === (items ?? undefined)
            ? current
            : { ...current, [section]: items ?? undefined },
        ),
    }),
    [],
  );
  return { host, sections };
}

export function WorkspaceMenu({
  collection,
  sections,
}: {
  /** What acts on the whole collection; always first. */
  collection: WorkspaceMenuItem[];
  sections: WorkspaceMenuSections;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Actions are tiles in one grid, whoever owns them — the learner is
  // looking for "export" or "organize", not for which panel holds it.
  // Settings that stay on (follow the assistant, annotations) read as
  // switches, so they keep a row each under the grid.
  const all = [
    ...collection,
    ...(sections.material ?? []),
    ...(sections.conversation ?? []),
  ];
  const actions = all.filter((item) => item.active === undefined);
  const toggles = all.filter((item) => item.active !== undefined);
  const select = (item: WorkspaceMenuItem) => {
    // A toggle stays open so the learner sees it flip.
    if (item.active === undefined) setOpen(false);
    item.onSelect();
  };

  return (
    <div className="relative">
      <Tooltip label={t("More")} suppressed={open}>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--muted-foreground)] md:size-8 transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          aria-label={t("More")}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <MoreHorizontal size={16} />
        </button>
      </Tooltip>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            role="menu"
            aria-label={t("More")}
            className="absolute right-0 top-9 z-40 max-h-[calc(100vh-4rem)] w-[min(420px,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 text-[13px] shadow-[0_20px_50px_rgba(0,0,0,.14)]"
          >
            <p className="px-1 pb-2.5 font-serif text-[16px] font-bold text-[var(--foreground)]">
              {t("What else this material can do")}
            </p>
            {actions.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {actions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={item.disabled}
                      onClick={() => select(item)}
                      className={`${item.mobileOnly ? "md:hidden " : ""}flex min-h-[86px] flex-col items-start gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 text-left text-[var(--foreground)] transition hover:border-[var(--ring)] hover:bg-[var(--card)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[var(--border)] disabled:hover:bg-[var(--background)]`}
                    >
                      <Icon
                        size={17}
                        className={`shrink-0 text-[var(--muted-foreground)] ${item.spinning ? "animate-spin" : ""}`}
                      />
                      <span className="text-[13px] font-medium leading-snug">
                        {item.label}
                      </span>
                      {item.hint ? (
                        <span className="line-clamp-2 text-[12px] leading-snug text-[var(--muted-foreground)]">
                          {item.hint}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
            {toggles.length > 0 && (
              <div className="mt-2 border-t border-[var(--border)] pt-1.5">
                {toggles.map((item) => (
                  <MenuItem
                    key={item.key}
                    icon={item.icon}
                    label={item.label}
                    hint={item.hint}
                    active={item.active}
                    spinning={item.spinning}
                    disabled={item.disabled}
                    mobileOnly={item.mobileOnly}
                    onClick={() => select(item)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
