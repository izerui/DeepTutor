"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Settings } from "lucide-react";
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

/** The account menu (spec §3): the personal places one rarely needs from the rail. */
export function AccountMenu() {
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

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("Account menu") as string}
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 items-center gap-1 rounded-full p-0.5 pr-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
      >
        {auth?.username ? (
          <UserAvatar username={auth.username} userId={auth.user_id} avatar={auth.avatar} role={auth.role} size={32} suppressTitle />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--action-surface)] text-[var(--action)]">
            <Settings size={16} strokeWidth={1.7} aria-hidden="true" />
          </span>
        )}
        <ChevronDown size={13} strokeWidth={1.8} aria-hidden="true" className="max-md:hidden" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 flex w-64 flex-col gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--popover)] p-2 shadow-[var(--shadow-raised)]"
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
