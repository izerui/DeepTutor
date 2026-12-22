"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { pageActionClass } from "@/components/layout/FeaturePage";

import type { Capability } from "@/lib/capability-routes";

import { useCapabilityAccess } from "./CapabilityAccessContext";

/**
 * Full-surface "this feature is locked" notice. Shown in place of a feature
 * page when the current user lacks the required model capability. Never hides
 * the feature — it explains why it is unavailable and what to do.
 */
export function LockedFeatureNotice({
  capability,
}: {
  capability: Capability;
}) {
  const { t } = useTranslation();
  // Only the AI model is gated today; the learner-facing words say "AI"
  // rather than a model category.

  return (
    <div data-locked-capability={capability} className="flex h-full w-full items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_40%,transparent)] px-8 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--background)] text-[var(--muted-foreground)]">
          <Lock size={20} strokeWidth={1.8} />
        </div>
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          {t("Waiting for your administrator")}
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
          {t("This part uses AI, which is not on for your account yet. Ask your administrator to turn it on; it opens as soon as they do.")}
        </p>
        <Link href="/market" className={pageActionClass("secondary")}>
          {t("Browse the learning market meanwhile")}
        </Link>
      </div>
    </div>
  );
}

/**
 * Renders {children} only when the user has the required capability; otherwise
 * renders the locked notice. Pass capability=null to never gate.
 */
export function RequireCapability({
  capability,
  children,
}: {
  capability: Capability | null;
  children: React.ReactNode;
}) {
  const { has } = useCapabilityAccess();
  if (capability && !has(capability)) {
    return <LockedFeatureNotice capability={capability} />;
  }
  return <>{children}</>;
}
