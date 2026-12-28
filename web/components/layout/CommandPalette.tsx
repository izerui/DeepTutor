"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { MessagesSquare, Search, SlidersHorizontal, Store, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { SETTINGS_ITEMS, settingHref } from "@/features/settings/navigation/settings-items";
import { settingsPageLabel, visibleSettingsPages } from "@/features/settings/navigation/settings-pages";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { navigateTask } from "@/lib/workspace-scope";
import { Dialog } from "@/shared/ui/Dialog";
import { DESTINATIONS } from "./nav-model";

interface Hit {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  run: () => void;
}

/** Opens on ⌘K / Ctrl K anywhere, and from the header's search button. */
export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { open, setOpen };
}

/**
 * Search every place in the app and the two things one can do with a phrase:
 * ask the tutor, or look for it in the learning market (spec §3). Anything
 * not on the rail is reachable from here.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { has } = useCapabilityAccess();
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  const hits = useMemo<Hit[]>(() => {
    const text = query.trim();
    const needle = text.toLowerCase();
    const go = (href: string) => () => {
      onClose();
      navigateTask(href, router.push);
    };
    const places = Object.values(DESTINATIONS)
      .filter((entry) => !entry.adminOnly || (authEnabled && isAdmin))
      .filter((entry) => !entry.requires || has(entry.requires))
      .map((entry) => ({
        id: entry.key,
        label: t(entry.label) as string,
        hint: t(entry.hint) as string,
        icon: entry.icon,
        run: go(entry.href),
      }))
      .filter((hit) => !needle || `${hit.label} ${hit.hint}`.toLowerCase().includes(needle));
    if (!text) return places;
    // Settings pages, and the single settings on them, are found by name only.
    const pages = visibleSettingsPages({ resolved: true, hideAdminOnly: authEnabled && !isAdmin, showLearnerOnly: authEnabled && !isAdmin });
    const zh = i18n.language?.toLowerCase().startsWith("zh");
    const pageName = (key: string) => {
      const page = pages.find((item) => item.key === key);
      if (!page) return "";
      const label = settingsPageLabel(page.key, page.label);
      return zh ? label.zh : (t(label.en) as string);
    };
    const settings: Hit[] = [
      ...SETTINGS_ITEMS.filter((item) => pageName(item.page)).map((item) => ({
        id: `setting-${item.page}-${item.title}`,
        label: t(item.title) as string,
        hint: `${t("Settings")} › ${pageName(item.page)}`,
        words: item.words,
        icon: SlidersHorizontal,
        run: go(settingHref(item)),
      })),
      ...pages.map((page) => ({
        id: `settings-${page.key}`,
        label: pageName(page.key),
        hint: `${t("Settings")} › ${zh ? page.blurb.zh : t(page.blurb.en)}`,
        words: `${page.key} ${page.label.en} ${page.label.zh}`,
        icon: page.icon,
        run: go(page.href),
      })),
    ].filter((hit) => `${hit.label} ${hit.words}`.toLowerCase().includes(needle)).slice(0, 6);
    const actions: Hit[] = [
      {
        id: "market-search",
        label: t("Search the learning market for “{{text}}”", { text }) as string,
        hint: t("Courses, paths, books and practice sets") as string,
        icon: Store,
        run: go(`/market?q=${encodeURIComponent(text)}`),
      },
    ];
    if (has("llm")) {
      actions.unshift({
        id: "ask",
        label: t("Ask the tutor: “{{text}}”", { text }) as string,
        hint: t("Opens in Chat so you can review it before sending.") as string,
        icon: MessagesSquare,
        run: () => {
          setPendingPrompt(text, "chat");
          go("/chat")();
        },
      });
    }
    return [...places, ...settings, ...actions];
  }, [authEnabled, has, i18n.language, isAdmin, onClose, query, router.push, t]);

  const active = Math.min(cursor, Math.max(hits.length - 1, 0));
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + hits.length) % Math.max(hits.length, 1);
      setCursor(next);
      document.getElementById(`dt-hit-${hits[next]?.id}`)?.scrollIntoView?.({ block: "nearest" });
    } else if (event.key === "Enter" && hits[active]) {
      event.preventDefault();
      hits[active].run();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        setQuery("");
        onClose();
      }}
      title={t("Search") as string}
      closeLabel={t("Close") as string}
      size="md"
    >
      <label className="flex h-11 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 focus-within:border-[var(--ring)]">
        <Search size={16} strokeWidth={1.7} className="text-[var(--muted-foreground)]" aria-hidden="true" />
        <input
          data-autofocus
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={t("Search pages, or type a question") as string}
          aria-label={t("Search pages, or type a question") as string}
          aria-controls="dt-command-hits"
          aria-activedescendant={hits[active] ? `dt-hit-${hits[active].id}` : undefined}
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
        />
      </label>
      <ul id="dt-command-hits" role="listbox" aria-label={t("Search") as string} className="mt-3 max-h-[min(60dvh,420px)] overflow-y-auto">
        {hits.map((hit, index) => {
          const Icon = hit.icon;
          return (
            <li
              key={hit.id}
              id={`dt-hit-${hit.id}`}
              role="option"
              aria-selected={index === active}
              onClick={hit.run}
              onMouseEnter={() => setCursor(index)}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left transition-colors ${
                index === active ? "bg-[var(--surface-hover)]" : ""
              }`}
            >
              <Icon size={18} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">{hit.label}</span>
                <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{hit.hint}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
