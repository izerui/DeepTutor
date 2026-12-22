"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";

import { NavItem } from "./NavItem";
import { DESTINATIONS, MOBILE_TABS, areaFor } from "./nav-model";

/**
 * The phone tab bar (spec §3): four destinations and "Menu", which opens the
 * rail itself rather than a separate grid of everything.
 */
export function MobileTabBar({ menuOpen, onOpenMenu }: { menuOpen: boolean; onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const area = areaFor(pathname);
  const inTabs = MOBILE_TABS.some((key) => key === area?.key);
  return (
    <nav
      aria-label={t("Main navigation") as string}
      className="dt-tab-bar flex shrink-0 items-stretch gap-1 border-t border-[var(--border-soft)] bg-[var(--card)] px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
    >
      {MOBILE_TABS.map((key) => (
        <NavItem key={key} entry={DESTINATIONS[key]} active={area?.key === key} layout="tab" />
      ))}
      <button
        type="button"
        onClick={onOpenMenu}
        aria-expanded={menuOpen}
        aria-current={!inTabs && area ? "page" : undefined}
        className="dt-nav-item flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-sm py-1.5 text-[12px] font-medium"
      >
        <Menu size={20} strokeWidth={1.7} aria-hidden="true" />
        <span>{t("Menu tab")}</span>
      </button>
    </nav>
  );
}
