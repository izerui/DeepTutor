"use client";

import Link from "next/link";
import { SkillLibraryScope } from "./SkillLibraryScope";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FeaturePage } from "@/components/layout/FeaturePage";
import SpaceSideNav from "./SpaceSideNav";

// Hub-and-spoke: the dashboard at `/space` is the only navigator. Once inside a
// section we don't re-list every sibling on a rail — a single "back to the hub"
// link keeps the section focused and sends you to the overview to switch.
function BackToHub() {
  const { t } = useTranslation();
  return (
    <Link
      href="/space"
      className="group inline-flex items-center gap-1.5 text-[13px] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
    >
      <ArrowLeft
        size={15}
        strokeWidth={1.8}
        className="transition-transform group-hover:-translate-x-0.5"
      />
      {t("Learning Space")}
    </Link>
  );
}

export default function SpaceMain({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname() ?? "";
  const isDashboard = pathname === "/space";
  // The question bank is a list page of its own: table, filters and detail fill the width.
  if (pathname.startsWith("/space/questions")) return <>{children}</>;

  // Desktop: grouped section rail on the left, the section on the right.
  // Phones keep the single "back to the hub" link.
  return (
    <div className="flex h-full min-h-0 w-full min-w-0">
      <SpaceSideNav className="hidden lg:flex" />
      <div className="min-h-0 min-w-0 flex-1">
    <FeaturePage>
      {!isDashboard && (
        <div className="mb-5 lg:hidden">
          <BackToHub />
        </div>
      )}
      {['/space/skills', '/space/mcp'].includes(pathname) && (
        <div className="mb-5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[14px] text-[var(--muted-foreground)]">
          <ResourceLibraryNote />
        </div>
      )}
      {pathname === "/space/skills" && <SkillLibraryScope />}
      {children}
    </FeaturePage>
      </div>
    </div>
  );
}

function ResourceLibraryNote() {
  const { t } = useTranslation();
  return <>{t("Account resource library. Manage resources here and assign them to workspaces in Settings.")} <Link className="underline" href="/settings#workspace">{t("Workspaces")}</Link></>;
}
