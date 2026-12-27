"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { useAreaAccess } from "@/components/layout/area-access";
import { listPartners, type PartnerInfo } from "@/lib/partners-api";
import { navigateTask } from "@/lib/workspace-scope";

const MANAGE = "manage";
const TUTOR = "tutor";

/** Who the learner talks with: the tutor, or one of their companions. Choosing opens that conversation. */
export function WhoPicker({ current = null, className = "" }: { current?: Pick<PartnerInfo, "partner_id" | "name"> | null; className?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { landing } = useAreaAccess();
  const [partners, setPartners] = useState<Pick<PartnerInfo, "partner_id" | "name">[]>([]);
  const manage = landing("partners");
  useEffect(() => {
    if (!manage) return;
    let alive = true;
    listPartners().then((rows) => alive && setPartners(rows), () => undefined);
    return () => {
      alive = false;
    };
  }, [manage]);
  if (!manage) return null;
  const list = current && !partners.some((partner) => partner.partner_id === current.partner_id) ? [current, ...partners] : partners;
  return (
    <select aria-label={t("Who to talk with")} className={`dt-filter h-9 max-w-[180px] rounded-sm border bg-[var(--card)] px-3 text-[14px] max-sm:max-w-none ${className}`} value={current?.partner_id ?? TUTOR}
      onChange={(event) => {
        const next = event.target.value;
        if (next === MANAGE) navigateTask(manage, router.push);
        else if (next === TUTOR) navigateTask("/chat", router.push);
        else navigateTask(`/partners/${encodeURIComponent(next)}`, router.push);
      }}>
      <option value={TUTOR}>{t("The tutor")}</option>
      {list.map((partner) => <option key={partner.partner_id} value={partner.partner_id}>{partner.name}</option>)}
      <option value={MANAGE}>{t("Manage companions…")}</option>
    </select>
  );
}
