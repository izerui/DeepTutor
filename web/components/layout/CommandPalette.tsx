"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FileText, MessagesSquare, Search, SlidersHorizontal, Store, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { SETTINGS_ITEMS, settingHref } from "@/features/settings/navigation/settings-items";
import { settingsPageLabel, visibleSettingsPages } from "@/features/settings/navigation/settings-pages";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { navigateTask } from "@/lib/workspace-scope";
import { Dialog } from "@/shared/ui/Dialog";
import { DESTINATIONS } from "./nav-model";
import type { OwnFound } from "./own-content";

interface Hit {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** The heading it stands under. */
  group: string;
  run: () => void;
}

/** Long enough into a pause that one is done typing. */
const PAUSE_MS = 300;

/** The words typed, set off where they are found. */
function Marked({ text, query }: { text: string; query: string }): ReactNode {
  const words = query.trim().split(/\s+/).filter(Boolean).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  return text.split(new RegExp(`(${words.join("|")})`, "gi")).map((part, index) => (index % 2 ? <mark key={index} className="rounded-xs bg-[var(--accent)] text-inherit">{part}</mark> : part));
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
 * Search every place in the app, what the learner has in it (their courses,
 * material, pages, conversations), and the two things one can do with a
 * phrase: ask the tutor, or look for it in the learning market (spec §3).
 * Anything not on the rail is reachable from here.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { has } = useCapabilityAccess();
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  // Their own things are looked up once the typing pauses; an answer to
  // earlier words is dropped. What was read is let go when the box closes.
  const ai = has("llm");
  const look = useRef<Promise<(query: string, signal: AbortSignal) => Promise<OwnFound>> | null>(null);
  const [found, setFound] = useState<(OwnFound & { query: string }) | null>(null);
  const text = query.trim();
  useEffect(() => {
    if (!open) return;
    return () => {
      look.current = null;
      setFound(null);
      setQuery("");
      setCursor(0);
    };
  }, [ai, open]);
  useEffect(() => {
    if (!open || !text) return;
    const stop = new AbortController();
    const timer = window.setTimeout(() => {
      look.current ??= import("./own-content").then(({ ownContent }) => ownContent((key) => t(key) as string, ai));
      void look.current.then((find) => find(text, stop.signal)).then((next) => {
        if (!stop.signal.aborted) setFound({ ...next, query: text });
      });
    }, PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [ai, open, t, text]);
  const own = found?.query === text && text ? found : null;

  const hits = useMemo<Hit[]>(() => {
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
        group: "Pages and tools",
        run: go(entry.href),
      }))
      .filter((hit) => !needle || `${hit.label} ${hit.hint}`.toLowerCase().includes(needle));
    if (!text) return places;
    const mine: Hit[] = (own?.items ?? []).map((item) => ({
      id: `own-${item.key}`,
      label: item.title,
      hint: [item.kind, item.excerpt].filter(Boolean).join(" · "),
      icon: item.key.startsWith("chat:") ? MessagesSquare : FileText,
      group: "What you have",
      run: go(item.href),
    }));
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
        group: "Settings",
        run: go(settingHref(item)),
      })),
      ...pages.map((page) => ({
        id: `settings-${page.key}`,
        label: pageName(page.key),
        hint: `${t("Settings")} › ${zh ? page.blurb.zh : t(page.blurb.en)}`,
        words: `${page.key} ${page.label.en} ${page.label.zh}`,
        icon: page.icon,
        group: "Settings",
        run: go(page.href),
      })),
    ].filter((hit) => `${hit.label} ${hit.words}`.toLowerCase().includes(needle)).slice(0, 6);
    const actions: Hit[] = [
      {
        id: "market-search",
        label: t("Search the learning market for “{{text}}”", { text }) as string,
        hint: t("Courses, paths, books and practice sets") as string,
        icon: Store,
        group: "Take it further",
        run: go(`/market?q=${encodeURIComponent(text)}`),
      },
    ];
    if (has("llm")) {
      actions.unshift({
        id: "ask",
        label: t("Ask the tutor: “{{text}}”", { text }) as string,
        hint: t("Opens in Chat so you can review it before sending.") as string,
        icon: MessagesSquare,
        group: "Take it further",
        run: () => {
          setPendingPrompt(text, "chat");
          go("/chat")();
        },
      });
    }
    return [...places, ...mine, ...settings, ...actions];
  }, [authEnabled, has, i18n.language, isAdmin, onClose, own, router.push, t, text]);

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
      onClose={onClose}
      title={t("Search") as string}
      closeLabel={t("Close") as string}
      size="md"
    >
      <label className="flex h-11 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 focus-within:border-[var(--ring)]">
        <Search size={16} strokeWidth={1.7} className="text-[var(--muted-foreground)]" aria-hidden="true" />
        <input
          data-autofocus="always"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={t("Search pages and what you have, or ask") as string}
          aria-label={t("Search pages and what you have, or ask") as string}
          aria-controls="dt-command-hits"
          aria-activedescendant={hits[active] ? `dt-hit-${hits[active].id}` : undefined}
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
        />
      </label>
      <ul id="dt-command-hits" role="listbox" aria-label={t("Search") as string} className="mt-3 max-h-[min(60dvh,420px)] overflow-y-auto">
        {hits.map((hit, index) => {
          const Icon = hit.icon;
          return (
            <Fragment key={hit.id}>
            {text && hits[index - 1]?.group !== hit.group ? <li role="presentation" className="px-3 pb-1 pt-3 text-[12px] font-medium text-[var(--muted-foreground)] first:pt-0">{t(hit.group)}</li> : null}
            <li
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
                <span className="block truncate text-[14px] font-medium text-[var(--foreground)]"><Marked text={hit.label} query={text} /></span>
                <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{hit.hint}</span>
              </span>
            </li>
            </Fragment>
          );
        })}
      </ul>
      {text ? (
        <p role="status" className="mt-2 min-h-[18px] px-3 text-[12px] text-[var(--muted-foreground)]">
          {!own ? t("Looking through what you have…") : own.partial ? t("Some of what you have could not be looked through.") : own.items.length ? "" : t("Nothing you have is called that.")}
        </p>
      ) : null}
    </Dialog>
  );
}
