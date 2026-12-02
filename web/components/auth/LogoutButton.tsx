"use client";

import Tooltip from "@/shared/ui/Tooltip";
import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { logout } from "@/lib/auth";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { browserPath } from "@/lib/workspace-scope";

interface LogoutButtonProps {
  collapsed?: boolean;
}

export function LogoutButton({ collapsed = false }: LogoutButtonProps) {
  const { t } = useTranslation();
  const { enabled } = useAuthStatus();

  if (!enabled) return null;

  async function handleLogout() {
    await logout();
    window.location.replace(browserPath("/login"));
  }

  if (collapsed) {
    return (
      <Tooltip label={t("Sign out")} side="top">
        <button
          onClick={handleLogout}
          className="rounded-sm p-2 text-[var(--muted-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--background)_50%,transparent)] hover:text-destructive"
          aria-label={t("Sign out")}
        >
          <LogOut size={16} strokeWidth={1.5} />
        </button>
      </Tooltip>
    );
  }

  return (
    <button
      onClick={handleLogout}
      className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-[13.5px] text-[var(--muted-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--background)_50%,transparent)] hover:text-destructive"
    >
      <LogOut size={16} strokeWidth={1.5} />
      <span>{t("Sign out")}</span>
    </button>
  );
}
