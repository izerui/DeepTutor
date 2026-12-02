"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";

import { AdminNav } from "@/components/catalog/AdminNav";
import { AiLimitSetting } from "@/components/home/AiUsage";
import { FeaturePage, PageHeader } from "@/components/layout/FeaturePage";

/** Administration › AI usage limit: the default daily AI for every learner (batch 3 §8). */
export function AdminQuotaPage() {
  const { t } = useTranslation();
  return (
    <FeaturePage>
      <AdminNav />
      <PageHeader
        title={t("AI usage limit")}
        description={t("Counted per learner per day. Once it is used up, requests that need a model stop until the next day.")}
      />
      <div className="mt-6 max-w-[640px] space-y-4">
        <AiLimitSetting />
        <p className="text-[12px] text-[var(--muted-foreground)]">
          {t("A single learner's limit can be set in User Management.")}{" "}
          <Link href="/admin/users" className="text-[var(--primary)] hover:underline">{t("User Management")}</Link>
        </p>
      </div>
    </FeaturePage>
  );
}
