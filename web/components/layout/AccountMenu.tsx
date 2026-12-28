"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";

import { LogoutButton } from "@/components/auth/LogoutButton";
import { ProfileLink } from "@/components/auth/ProfileLink";
import { VersionBadge } from "@/components/sidebar/VersionBadge";
import { ThemePicker } from "@/components/ThemeControls";
import { UserAvatar } from "@/components/UserAvatar";
import { fetchAuthStatus, type AuthStatus } from "@/lib/auth";
import { AUTH_PROFILE_CHANGED_EVENT } from "@/lib/profile-api";
import { NavItem } from "./NavItem";
import { ACCOUNT_LINKS, DESTINATIONS, areaFor } from "./nav-model";
import { usePopover } from "./shell-state";

/**
 * The account menu: the personal places one rarely needs from the rail. It
 * opens from the header's avatar and from the name at the foot of the rail.
 */
export function AccountMenu({ placement = "header", compact = false }: { placement?: "header" | "rail"; compact?: boolean }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { open, setOpen, box } = usePopover(pathname);
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const area = areaFor(pathname);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchAuthStatus().then((next) => {
        if (alive && next?.enabled && next?.authenticated) setAuth(next);
      });
    void load();
    // A new avatar saved on the profile page shows up here without a reload.
    window.addEventListener(AUTH_PROFILE_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(AUTH_PROFILE_CHANGED_EVENT, load);
    };
  }, []);

  const face = auth?.username ? (
    <UserAvatar username={auth.username} userId={auth.user_id} avatar={auth.avatar} role={auth.role} size={32} suppressTitle />
  ) : (
    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--avatar-line)] bg-[var(--accent)] text-[var(--primary-hover)]">
      <UserRound size={16} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
  const rail = placement === "rail";
  // Without sign-in there is no name to show; the header's avatar still opens the menu.
  if (rail && !auth?.username) return null;

  return (
    <div ref={box} className={`relative ${rail && !compact ? "w-full" : ""}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={t("Account menu") as string}
        onClick={() => setOpen((value) => !value)}
        className={rail && !compact
          ? "flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left transition-colors hover:bg-[var(--muted)]"
          : "dt-hit flex rounded-full transition-shadow hover:shadow-[0_0_0_3px_var(--muted)] aria-expanded:shadow-[0_0_0_3px_var(--ring-soft)]"}
      >
        {face}
        {rail && !compact ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-[var(--foreground)]">{auth?.username}</span>
            <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{t(auth?.role === "admin" ? "Administrator" : "Learner")}</span>
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          role="group"
          aria-label={t("Account menu") as string}
          className={`dt-popover-in absolute z-50 flex w-64 flex-col gap-0.5 rounded-md border border-[var(--border)] bg-[var(--popover)] p-1 shadow-[var(--shadow-raised)] ${
            rail ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"
          }`}
        >
          <ProfileLink />
          {ACCOUNT_LINKS.map((key) => (
            <NavItem key={key} entry={DESTINATIONS[key]} active={area?.key === key} layout="menu" />
          ))}
          <div className="my-1 border-t border-[var(--border-soft)]" />
          <ThemePicker />
          <LogoutButton />
          <div className="mt-1 border-t border-[var(--border-soft)] pt-1">
            <VersionBadge withLabel />
          </div>
        </div>
      ) : null}
    </div>
  );
}
