"use client";

import { MapPinOff } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

import { pageActionClass } from "@/components/layout/FeaturePage";
import { WholePageNotice } from "@/components/layout/WholePageNotice";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <WholePageNotice icon={<MapPinOff size={20} strokeWidth={1.8} />} title={t("There is no such page")} description={t("The link may be old or mistyped. Everything you were learning is still there.")}>
      <Link href="/" className={pageActionClass("primary")}>{t("Go to today")}</Link>
      <button type="button" className={pageActionClass("secondary")} onClick={() => window.history.back()}>{t("Back to the last page")}</button>
    </WholePageNotice>
  );
}
