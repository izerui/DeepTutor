"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, ChevronDown, Clock, Folder, Lock, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { AdminLink } from "@/components/auth/AdminLink";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ProfileLink } from "@/components/auth/ProfileLink";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import {
  MORE_NAV,
  TOP_NAV,
  isTopNavActive,
  type TopNavEntry,
} from "@/components/sidebar/nav-entries";
import { VersionBadge } from "@/components/sidebar/VersionBadge";
import { UserAvatar } from "@/components/UserAvatar";
import { fetchAuthStatus, type AuthStatus } from "@/lib/auth";
import { AUTH_PROFILE_CHANGED_EVENT } from "@/lib/profile-api";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { useChatWorkspaces } from "@/hooks/useChatWorkspaces";
import { getPracticeSummary } from "@/lib/practice-api";
import { practiceRoute } from "@/lib/learning-routes";
import { activeWorkspaceId, assetPath, selectWorkspace } from "@/lib/workspace-scope";
import Tooltip from "@/shared/ui/Tooltip";
import { ThemePicker, ThemeToggle } from "@/components/ThemeControls";

const pill =
  "inline-flex h-9 items-center gap-1.5 rounded-sm px-3.5 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const pillIdle =
  "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]";
const pillActive = "bg-card font-semibold text-primary shadow-[var(--shadow-control)]";
const compactQuery = "(max-width: 1199px)";
function subscribeCompact(notify: () => void) {
  const media = window.matchMedia?.(compactQuery);
  media?.addEventListener?.("change", notify);
  return () => media?.removeEventListener?.("change", notify);
}

function subscribeToHistory(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

/** Closes a popover on outside click, Escape, and route change. */
function usePopover(pathname: string) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const [trackedPath, setTrackedPath] = useState(pathname);
  if (trackedPath !== pathname) {
    setTrackedPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, box };
}

function PendingNavigation() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden="true" className="dt-navigation-pending" /> : null;
}

function NavLink({
  entry,
  active,
  locked,
  lockedTooltip,
  className,
  children,
}: {
  entry: TopNavEntry;
  active: boolean;
  locked: boolean;
  lockedTooltip: string;
  className: string;
  children: ReactNode;
}) {
  const [intent, setIntent] = useState(false);
  if (locked) {
    return (
      <Tooltip label={lockedTooltip}>
        <span aria-disabled="true" className={`${className} cursor-not-allowed opacity-60`}>
          {children}
          <Lock size={12} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </Tooltip>
    );
  }
  return (
    <Link
      href={entry.href}
      prefetch={intent ? null : false}
      onMouseEnter={() => setIntent(true)}
      onFocus={() => setIntent(true)}
      onTouchStart={() => setIntent(true)}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {children}
      <PendingNavigation />
    </Link>
  );
}

/**
 * Desktop top navigation (≥768px): brand, six fixed destinations, a "More"
 * menu for the rest, notifications and the account menu. The phone layout
 * keeps the drawer sidebar instead (see AppShell).
 */
export default function TopNav() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { has } = useCapabilityAccess();
  const { open: moreOpen, setOpen: setMoreOpen, box: moreBox } = usePopover(pathname);
  const {
    open: accountOpen,
    setOpen: setAccountOpen,
    box: accountBox,
  } = usePopover(pathname);
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const {
    open: wsOpen,
    setOpen: setWsOpen,
    box: wsBox,
  } = usePopover(pathname);
  const { workspaces } = useChatWorkspaces();
  // The active workspace lives in the URL (?dt_workspace=); TopNav re-renders on
  // every route change, so reading it per render keeps the label current.
  const workspaceId = useSyncExternalStore(subscribeToHistory, activeWorkspaceId, () => "");
  const currentWorkspace = workspaces.find((row) => row.workspace_id === workspaceId);
  const [due, setDue] = useState(0);
  useEffect(() => {
    let alive = true;
    getPracticeSummary("", "*")
      .then((summary) => alive && setDue(summary.due ?? 0))
      .catch(() => alive && setDue(0));
    return () => {
      alive = false;
    };
  }, [pathname]);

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

  const lockedTooltip = t("Locked — contact your administrator to get access.") as string;
  const isLocked = (entry: TopNavEntry) => (entry.requires ? !has(entry.requires) : false);
  const compact = useSyncExternalStore(subscribeCompact,
    () => window.matchMedia?.(compactQuery).matches ?? false, () => false);
  const topEntries = compact ? TOP_NAV.slice(0, 2) : TOP_NAV;
  const moreEntries = compact ? [...TOP_NAV.slice(2), ...MORE_NAV] : MORE_NAV;
  const activeMore = moreEntries.find((entry) => isTopNavActive(pathname, entry));
  const settingsActive = pathname === "/settings" || pathname.startsWith("/settings/");
  // Administration has its own top-level entry, as in the prototype; the home is the same for everyone.
  const { enabled: authEnabled, isAdmin } = useAuthStatus();
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <header className="dt-top-nav flex h-[60px] shrink-0 items-center gap-6 border-b border-[var(--border)] bg-[var(--background)] px-6">
      <Link href="/start" prefetch={false} className="flex shrink-0 items-center gap-2.5">
        <Image
          src={assetPath("/logo.png")}
          alt=""
          width={28}
          height={28}
          className="h-7 w-7"
          priority
        />
        <span className="text-[15px] font-semibold text-[var(--foreground)]">DeepTutor</span>
      </Link>

      <nav aria-label={t("Main navigation") as string} className="flex min-w-0 items-center gap-1">
        {topEntries.map((entry) => {
          const active = isTopNavActive(pathname, entry);
          return (
            <NavLink
              key={entry.href}
              entry={entry}
              active={active}
              locked={isLocked(entry)}
              lockedTooltip={lockedTooltip}
              className={`${pill} ${active ? pillActive : pillIdle}`}
            >
              {t(entry.label)}
            </NavLink>
          );
        })}

        <div ref={moreBox} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((value) => !value)}
            className={`${pill} ${activeMore ? pillActive : pillIdle}`}
          >
            {activeMore && !compact ? t(activeMore.label) : t("More")}
            <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>
          {moreOpen ? (
            <div
              role="menu"
              className="absolute left-0 top-full z-50 mt-2 grid w-[440px] grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--popover)] p-2 shadow-[var(--shadow-raised)]"
            >
              {moreEntries.map((entry) => {
                const active = isTopNavActive(pathname, entry);
                const Icon = entry.icon;
                return (
                  <NavLink
                    key={entry.href}
                    entry={entry}
                    active={active}
                    locked={isLocked(entry)}
                    lockedTooltip={lockedTooltip}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] transition-colors ${
                      active
                        ? "bg-[var(--accent)] font-semibold text-[var(--foreground)]"
                        : "text-[var(--foreground)] hover:bg-[var(--secondary)]"
                    }`}
                  >
                    <Icon size={17} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{t(entry.label)}</span>
                  </NavLink>
                );
              })}
            </div>
          ) : null}
        </div>
        {authEnabled && isAdmin ? (
          <Link
            href="/admin/users"
            prefetch={false}
            aria-current={adminActive ? "page" : undefined}
            data-testid="top-nav-admin"
            className={`${pill} ${adminActive ? pillActive : pillIdle}`}
          >
            {t("Admin")}
          </Link>
        ) : null}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <ThemeToggle />
        {workspaces.length > 0 ? (
          <div ref={wsBox} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={wsOpen}
              aria-label={t("Workspace") as string}
              onClick={() => setWsOpen((value) => !value)}
              className="flex h-[34px] max-w-[200px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
            >
              <Folder size={15} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
              <span className="truncate">{currentWorkspace?.display_name || t("Default workspace")}</span>
              <ChevronDown size={13} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
            </button>
            {wsOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 flex w-64 flex-col gap-0.5 rounded-2xl border border-[var(--border)] bg-[var(--popover)] p-2 shadow-[var(--shadow-raised)]"
              >
                {[{ workspace_id: "", display_name: t("Default workspace") as string }, ...workspaces.filter((row) => !row.archived)].map((row) => {
                  const current = row.workspace_id === workspaceId;
                  return (
                    <button
                      key={row.workspace_id || "default"}
                      type="button"
                      role="menuitemradio"
                      aria-checked={current}
                      onClick={() => {
                        setWsOpen(false);
                        if (!current) void selectWorkspace(row.workspace_id, pathname);
                      }}
                      className={`flex min-h-9 items-center gap-2 rounded-lg px-3 text-left text-[13.5px] transition-colors ${
                        current ? "bg-[var(--accent)] font-semibold" : "hover:bg-[var(--secondary)]"
                      }`}
                    >
                      <Folder size={15} strokeWidth={1.7} className="shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{row.display_name}</span>
                      {current ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
        {due > 0 ? (
          <Link
            href={practiceRoute(undefined, "")}
            prefetch={false}
            className="flex h-[34px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
          >
            <Clock size={15} strokeWidth={1.7} className="text-[var(--warning-foreground)]" aria-hidden="true" />
            {t("{{count}} reviews due", { count: due })}
          </Link>
        ) : null}
        <NotificationBell placement="below" />
        <div ref={accountBox} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            aria-label={t("Account menu") as string}
            onClick={() => setAccountOpen((value) => !value)}
            className="flex h-9 items-center gap-2 rounded-full pl-1 pr-3 text-[13px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            {auth?.username ? (
              <>
                <UserAvatar
                  username={auth.username}
                  userId={auth.user_id}
                  avatar={auth.avatar}
                  role={auth.role}
                  size={28}
                  suppressTitle
                />
                <span className="hidden max-w-[140px] truncate xl:inline">{auth.username}</span>
              </>
            ) : (
              <>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)]">
                  <Settings size={15} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span>{t("Settings")}</span>
              </>
            )}
            <ChevronDown size={13} strokeWidth={1.8} aria-hidden="true" />
          </button>
          {accountOpen ? (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-2 flex w-64 flex-col gap-0.5 rounded-2xl border border-[var(--border)] bg-[var(--popover)] p-2 shadow-[var(--shadow-raised)]"
            >
              <ProfileLink />
              <Link
                href="/settings"
                prefetch={false}
                className={`flex min-h-8 items-center gap-2 rounded-xs px-2.5 py-1.5 text-[13px] transition-colors ${
                  settingsActive
                    ? "bg-[var(--accent)] font-medium text-[var(--foreground)]"
                    : "text-foreground/85 hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                }`}
              >
                <Settings size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>{t("Settings")}</span>
              </Link>
              <AdminLink />
              <ThemePicker />
              <LogoutButton />
              <div className="mt-1 border-t border-[var(--border)] pt-1">
                <VersionBadge withLabel />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
