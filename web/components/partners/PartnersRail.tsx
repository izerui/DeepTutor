"use client";

/**
 * Left rail of the Partners surface (desktop): every partner you own, the ones
 * shared with you, and your groups — so switching between them never leaves
 * the page. Phones keep the list on the index page instead.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listPartners, type PartnerInfo } from "@/lib/partners-api";
import { listPartnerGroups, type PartnerGroup } from "@/lib/partner-groups-api";
import { useDiscussionModeLabel } from "@/components/partners/group/DiscussionModePicker";
import PartnerAvatar from "@/components/partners/PartnerAvatar";

/** Fired by partner pages after a create / start / stop / delete so the rail
 * reflects the change without a navigation. */
export const PARTNERS_CHANGED_EVENT = "deeptutor:partners-changed";

export function notifyPartnersChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PARTNERS_CHANGED_EVENT));
  }
}

const ITEM_CLASS =
  "flex w-full min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors";

function itemClass(active: boolean) {
  return `${ITEM_CLASS} ${
    active
      ? "border-[var(--border)] bg-[var(--card)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      : "border-transparent hover:bg-[var(--secondary)]"
  }`;
}

export function PartnerStatus({ running }: { running: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
      <span
        aria-hidden
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          running ? "bg-[var(--success)]" : "bg-[var(--ring)]"
        }`}
      />
      {running ? t("Running") : t("Stopped")}
    </span>
  );
}

export default function PartnersRail() {
  const { t } = useTranslation();
  const modeLabel = useDiscussionModeLabel();
  const pathname = usePathname() ?? "";
  const [partners, setPartners] = useState<PartnerInfo[]>([]);
  const [groups, setGroups] = useState<PartnerGroup[]>([]);
  const [refresh, setRefresh] = useState(0);
  // The index page is the partners hub itself (its grid and header create);
  // the rail is for moving between partners once one is open.
  const onIndex = pathname.replace(/\/$/, "") === "/partners";

  useEffect(() => {
    const bump = () => setRefresh((value) => value + 1);
    window.addEventListener(PARTNERS_CHANGED_EVENT, bump);
    return () => window.removeEventListener(PARTNERS_CHANGED_EVENT, bump);
  }, []);

  useEffect(() => {
    if (onIndex) return;
    let cancelled = false;
    void (async () => {
      const [partnerList, groupList] = await Promise.all([
        listPartners().catch(() => null),
        listPartnerGroups().catch(() => null),
      ]);
      if (cancelled) return;
      if (partnerList) setPartners(partnerList);
      if (groupList) setGroups(groupList);
    })();
    return () => {
      cancelled = true;
    };
  }, [onIndex, pathname, refresh]);

  const own = partners.filter((partner) => partner.can_manage !== false);
  const shared = partners.filter((partner) => partner.can_manage === false);
  const runningCount = own.filter((partner) => partner.running).length;
  const canFormGroup = partners.length >= 2;

  const partnerHref = (id: string) => `/partners/${encodeURIComponent(id)}`;
  const groupHref = (id: string) => `/partners/groups/${encodeURIComponent(id)}`;
  const isActive = (href: string) =>
    pathname === href || pathname === decodeURIComponent(href);

  const partnerItem = (partner: PartnerInfo) => {
    const href = partnerHref(partner.partner_id);
    const active = isActive(href);
    return (
      <Link
        key={partner.partner_id}
        href={href}
        aria-current={active ? "page" : undefined}
        className={itemClass(active)}
      >
        <PartnerAvatar
          name={partner.name}
          emoji={partner.emoji}
          color={partner.color}
          image={partner.avatar}
          size={36}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">
            {partner.name}
          </span>
          <PartnerStatus running={partner.running} />
        </span>
      </Link>
    );
  };

  if (onIndex) return null;

  const sectionHead = "flex items-center justify-between px-2.5 pb-1.5 pt-4 text-[13px] text-[var(--muted-foreground)]";

  return (
    <aside
      aria-label={t("Partners")}
      className="hidden h-full w-[256px] shrink-0 flex-col overflow-y-auto border-r border-[var(--border)] px-3.5 pb-6 pt-4 lg:flex"
    >
      <Link
        href="/partners/new"
        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--action)] text-[14px] font-medium text-[var(--action-foreground)] transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        {t("New partner")}
      </Link>

      <Link href="/partners" className={sectionHead}>
        <span>
          {t("Partners")} · {own.length}
        </span>
        {own.length > 0 ? (
          <span className="text-[12px]">
            {runningCount} {t("Running")}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-col gap-1">{own.map(partnerItem)}</div>

      {shared.length > 0 ? (
        <>
          <div className={sectionHead}>{t("Shared with you")}</div>
          <div className="flex flex-col gap-1">{shared.map(partnerItem)}</div>
        </>
      ) : null}

      {partners.length > 0 ? (
        <>
          <div className={sectionHead}>
            <span>{t("Groups")}</span>
            {canFormGroup ? (
              <Link
                href="/partners/groups/new"
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t("New group")}
              </Link>
            ) : null}
          </div>
          <div className="flex flex-col gap-1">
            {groups.map((group) => {
              const href = groupHref(group.group_id);
              const active = isActive(href);
              return (
                <Link
                  key={group.group_id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={itemClass(active)}
                >
                  <span className="flex w-[52px] shrink-0 -space-x-2.5">
                    {group.members.slice(0, 3).map((member) => (
                      <PartnerAvatar
                        key={member.partner_id}
                        name={member.name}
                        emoji={member.emoji}
                        color={member.color}
                        image={member.avatar}
                        size={24}
                        className="ring-2 ring-[var(--background)]"
                      />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">
                      {group.name}
                    </span>
                    <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                      {t("{{count}} members", { count: group.member_ids.length })}
                      {" · "}
                      {modeLabel(group.discussion_mode)}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </aside>
  );
}
