"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm";

import { pageActionClass } from "@/components/layout/FeaturePage";
import { joinItem, leaveItem, type CatalogItemDetail } from "@/lib/catalog-api";

import { catalogError, studyHref } from "./catalog-format";

/**
 * The item's one primary action (platform batch 1 §5.1): join, or continue
 * studying once joined. Leaving lives in the page's "⋯" menu (see
 * `useLeaveItem`). Leaving keeps every record; joining again brings it all
 * back. ``onChanged`` reloads the item.
 */
export function JoinButton({ item, onChanged }: { item: CatalogItemDetail; onChanged: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (item.mine) return null;
  if (item.joined && item.closed) {
    // Audit fix B §2: instead of "Continue studying", why it cannot be studied; the records stay.
    return (
      <p className="text-[13px] text-[var(--muted-foreground)]" data-testid="item-unavailable">
        {item.unavailable === "taken_down"
          ? t("This was taken down. Your learning records are kept.")
          : item.unavailable === "archived"
            ? t("Its author withdrew this. Your learning records are kept.")
            : t("This content is no longer available.")}
      </p>
    );
  }
  if (item.joined) {
    return (
      <Link href={studyHref(item.study)} className={pageActionClass("primary")}>
        {t("Continue studying")}
      </Link>
    );
  }
  if (!item.can_join) return null;
  const join = async () => {
    setBusy(true);
    setError("");
    try {
      await joinItem(item.kind, item.id);
      onChanged();
    } catch (err) {
      setError(catalogError(err, t));
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" className={pageActionClass("primary")} disabled={busy} onClick={() => void join()}>
        {t("Join")}
      </button>
      {error && <span role="alert" className="text-[12px] text-destructive">{error}</span>}
    </span>
  );
}

/**
 * Leaving, for the "⋯" menu: only for what one joined oneself (what came with a
 * course leaves with the course). Returns `null` when leaving does not apply.
 */
export function useLeaveItem(item: CatalogItemDetail | null, onChanged: () => void) {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const canLeave = Boolean(item && !item.mine && item.joined && item.joined !== "course" && !item.closed);
  const leave = async () => {
    if (!item) return;
    if (!(await confirmAction(t("Leave this? Your records are kept, and come back if you join again."), t("Leave")))) return;
    setError("");
    try {
      await leaveItem(item.kind, item.id);
      onChanged();
    } catch (err) {
      setError(catalogError(err, t));
    }
  };
  return { canLeave, leave, error };
}
