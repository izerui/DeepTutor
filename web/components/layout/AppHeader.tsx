"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, MessageCircle, PanelLeft, Search } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ThemeToggle } from "@/components/ThemeControls";
import { getMyAiUsage, type AiUsage } from "@/lib/workbench-api";
import { openTutor } from "@/lib/tutor-focus";
import Tooltip from "@/shared/ui/Tooltip";
import { AccountMenu } from "./AccountMenu";
import { useAreaAccess } from "./area-access";
import { areaFor, destinationFor, groupOf } from "./nav-model";

const iconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]";
const pill =
  "h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]";

/** Today's AI allowance; nothing without a limit. */
function UsagePill() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [usage, setUsage] = useState<AiUsage | null>(null);
  useEffect(() => {
    let alive = true;
    getMyAiUsage().then((next) => alive && setUsage(next)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pathname]);
  if (!usage?.limit || usage.remaining_percent == null) return null;
  const used = Math.min(100, Math.max(0, 100 - usage.remaining_percent));
  return (
    <Tooltip label={t("Today's AI use") as string}>
      <Link href="/settings/usage" prefetch={false} className={`${pill} hidden lg:inline-flex`}>
        <span className="text-[var(--muted-foreground)]">{t("Today's AI use")}</span>
        <span aria-hidden="true" className="h-1.5 w-11 overflow-hidden rounded-full bg-[var(--muted)]">
          <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${used}%` }} />
        </span>
        <b className="font-semibold">{used}%</b>
      </Link>
    </Tooltip>
  );
}

/**
 * The top bar (docs/design/spec/navigation-and-layout.md §2): where the learner
 * is, search, and the tools every page shares. A page's title and its actions
 * stay in the page; this bar never carries a page's primary button.
 */
export function AppHeader({
  onSearch,
  onOpenMenu,
  onOpenConversations,
}: {
  onSearch: () => void;
  onOpenMenu: () => void;
  /** Chat routes on a phone: opens the conversation list. */
  onOpenConversations?: () => void;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { landing } = useAreaAccess();
  const here = destinationFor(pathname);
  const area = areaFor(pathname);
  const group = area ? groupOf(area.key) : null;
  const areaHref = area ? landing(area.key) : null;
  const inside = area && here && area.key !== here.key;
  const crumbs = [
    group ? <span key="group" className="max-md:hidden">{t(group)}</span> : null,
    inside
      ? areaHref
        ? <Link key="area" href={areaHref} prefetch={false} className="underline-offset-[3px] hover:text-[var(--foreground)] hover:underline max-md:hidden">{t(area.label)}</Link>
        : <span key="area" className="max-md:hidden">{t(area.label)}</span>
      : null,
    here ? <b key="here" aria-current="page" className="truncate font-semibold text-[var(--foreground)]">{t(here.label)}</b> : null,
  ].filter(Boolean);

  return (
    <header className="dt-app-header z-20 flex h-14 shrink-0 items-center gap-1.5 border-b border-[var(--border-soft)] bg-[color-mix(in_srgb,var(--background)_90%,transparent)] px-3 backdrop-blur-md md:gap-2.5 md:px-5">
      <button type="button" onClick={onOpenMenu} aria-label={t("Main navigation") as string} className={`${iconButton} -ml-1 rail:hidden`}>
        <Menu size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>
      {onOpenConversations ? (
        <button type="button" onClick={onOpenConversations} aria-label={t("Conversations") as string} className={`${iconButton} rail:hidden`}>
          <PanelLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      ) : null}

      <nav aria-label={t("You are here") as string} className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-[14px] text-[var(--muted-foreground)]">
        {crumbs.map((crumb, index) => (
          <Fragment key={index}>
            {index ? <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-[var(--border-hover)] max-md:hidden" /> : null}
            {crumb}
          </Fragment>
        ))}
      </nav>

      <button type="button" onClick={onSearch} aria-label={t("Search") as string} aria-keyshortcuts="Meta+K Control+K"
        className={`${pill} ml-auto inline-flex text-left text-[var(--muted-foreground)] max-md:h-9 max-md:w-9 max-md:justify-center max-md:border-transparent max-md:bg-transparent max-md:px-0 max-md:shadow-none md:w-[220px] xl:w-[300px]`}>
        <Search size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
        <span className="min-w-0 flex-1 truncate max-md:hidden">{t("Search pages, or type a question")}</span>
        <kbd className="rounded-xs border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-1.5 font-sans text-[12px] max-md:hidden">⌘K</kbd>
      </button>
      <UsagePill />
      {area?.key !== "chat" && landing("chat") ? (
        <Tooltip label={`${t("Ask the tutor")} (⌘J)`}>
          <button type="button" onClick={() => openTutor()} aria-haspopup="dialog" aria-keyshortcuts="Meta+J Control+J"
            className={`dt-mentor-link ${pill} inline-flex font-medium text-[var(--primary)] max-sm:w-9 max-sm:justify-center max-sm:px-0`}>
            <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />
            <span className="max-sm:sr-only">{t("Ask the tutor")}</span>
          </button>
        </Tooltip>
      ) : null}
      <ThemeToggle />
      <NotificationBell placement="below" />
      <AccountMenu />
    </header>
  );
}
