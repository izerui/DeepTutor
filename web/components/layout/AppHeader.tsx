"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, MessagesSquare, PanelLeft, Search } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ThemeToggle } from "@/components/ThemeControls";
import { assetPath } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { AccountMenu } from "./AccountMenu";
import { DESTINATIONS, RELATED, areaFor, destinationFor } from "./nav-model";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]";

/**
 * The page header (spec §3): where the learner is, the sibling pages of this
 * area, and the tools every page shares. Page titles and page actions stay in
 * the page itself; this bar never carries a page's primary button.
 */
export function AppHeader({
  onSearch,
  onOpenConversations,
}: {
  onSearch: () => void;
  /** Chat routes on a phone: opens the conversation list. */
  onOpenConversations?: () => void;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { has } = useCapabilityAccess();
  const here = destinationFor(pathname);
  const area = areaFor(pathname);
  // Siblings in the same area, never the page itself; the area's own page is
  // already the first step of the trail on its siblings.
  const related = ((area && RELATED[area.key]) || []).filter((key) => key !== here?.key);
  const onChat = area?.key === "chat";
  const chat = DESTINATIONS.chat;

  return (
    <header className="dt-app-header flex h-[52px] shrink-0 items-center gap-3 border-b border-[var(--border-soft)] bg-[var(--card)] px-3 md:h-16 md:gap-5 md:px-9">
      <Link href="/start" prefetch={false} aria-label="DeepTutor" className="shrink-0 md:hidden">
        <Image src={assetPath("/logo.png")} alt="" width={26} height={26} className="h-[26px] w-[26px]" />
      </Link>
      {onOpenConversations ? (
        <button type="button" onClick={onOpenConversations} aria-label={t("Conversations") as string} className={`${iconButton} md:hidden`}>
          <PanelLeft size={18} strokeWidth={1.7} />
        </button>
      ) : null}

      <nav aria-label={t("You are here") as string} className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[14px]">
        {area && here && area.key !== here.key ? (
          <>
            <Link href={area.href} prefetch={false} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:underline max-md:hidden">
              {t(area.label)}
            </Link>
            <ChevronRight size={14} className="shrink-0 text-[var(--muted-foreground)] max-md:hidden" aria-hidden="true" />
          </>
        ) : null}
        {here ? <strong className="truncate text-[15px] font-semibold text-[var(--foreground)]">{t(here.label)}</strong> : null}
      </nav>

      {related.length ? (
        <nav aria-label={t("Related pages") as string} className="flex min-w-0 items-center max-lg:hidden">
          {related.map((key) => (
            <Link
              key={key}
              href={DESTINATIONS[key].href}
              prefetch={false}
              className="flex min-h-[34px] items-center rounded-sm px-2.5 text-[14px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              {t(DESTINATIONS[key].label)}
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="ml-auto flex shrink-0 items-center gap-1.5 md:gap-2.5">
        <Tooltip label={`${t("Search")} (⌘K)`}>
          <button type="button" onClick={onSearch} aria-label={t("Search") as string} aria-keyshortcuts="Meta+K Control+K" className={iconButton}>
            <Search size={18} strokeWidth={1.7} />
          </button>
        </Tooltip>
        <ThemeToggle />
        <NotificationBell placement="below" />
        {!onChat && has("llm") ? (
          <Link
            href={chat.href}
            prefetch={false}
            className="dt-mentor-link flex min-h-9 items-center gap-2 rounded-sm border border-[var(--border-soft)] px-3.5 text-[14px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--action)] hover:bg-[var(--action-surface)] hover:text-[var(--action)] max-md:hidden"
          >
            <MessagesSquare size={16} strokeWidth={1.7} aria-hidden="true" />
            {t(chat.label)}
          </Link>
        ) : null}
        <AccountMenu />
      </div>
    </header>
  );
}
