"use client";

import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

import { useAreaAccess } from "./area-access";
import { NavItem } from "./NavItem";
import { DESTINATIONS, MOBILE_TABS, areaFor } from "./nav-model";
import { usePracticeDue } from "./shell-state";

/** The phone tab bar: the rail's first group. The header's menu button opens the rail itself. */
export function MobileTabBar() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const area = areaFor(pathname);
  const due = usePracticeDue(pathname);
  const { landing, hidden } = useAreaAccess();
  return (
    <nav
      aria-label={t("Main navigation") as string}
      className="dt-tab-bar flex shrink-0 items-stretch border-t border-[var(--border-soft)] bg-[var(--card)] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {MOBILE_TABS.filter((key) => !hidden.includes(key)).map((key) => (
        <NavItem key={key} entry={DESTINATIONS[key]} href={landing(key)} active={area?.key === key} layout="tab"
          badge={key === "practice" && due > 0 ? due : undefined} />
      ))}
    </nav>
  );
}
