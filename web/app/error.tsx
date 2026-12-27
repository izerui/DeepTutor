"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { pageActionClass } from "@/components/layout/FeaturePage";
import { WholePageNotice } from "@/components/layout/WholePageNotice";

/** A page that broke while showing. What was saved is on the server; the rest of the site still works. */
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <WholePageNotice icon={<TriangleAlert size={20} strokeWidth={1.8} />} title={t("This page could not be shown")} description={t("What you saved is not affected. Try again; if it keeps happening, tell an administrator what you were doing.")}>
      <button type="button" className={pageActionClass("primary")} onClick={reset}>{t("Try again")}</button>
      {/* A full load, so nothing of the broken page is carried along. */}
      <button type="button" className={pageActionClass("secondary")} onClick={() => window.location.reload()}>{t("Reload the page")}</button>
    </WholePageNotice>
  );
}
