import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

export const INPUT_CLS =
  "h-[30px] rounded-sm border border-[color-mix(in_srgb,var(--border)_30%,transparent)] bg-[color-mix(in_srgb,var(--background)_50%,transparent)] px-2.5 text-[12px] text-[var(--foreground)] outline-none transition-colors hover:border-[color-mix(in_srgb,var(--border)_50%,transparent)] focus:border-[color-mix(in_srgb,var(--primary)_35%,transparent)] placeholder:text-[color-mix(in_srgb,var(--muted-foreground)_40%,transparent)]";

export function Field({
  label,
  width,
  children,
}: {
  label: string;
  width?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col ${width || ""}`}>
      <span className="mb-0.5 text-[12px] font-medium text-[color-mix(in_srgb,var(--muted-foreground)_60%,transparent)]">
        {label}
      </span>
      {children}
    </label>
  );
}

/**
 * Shared header used by every capability-specific config panel
 * (Quiz / Math Animator / Visualize / Deep Research).
 *
 * The body is hidden when `collapsed` is true; a one-line summary is shown
 * next to the chevron so the user can verify the current settings without
 * expanding the panel.
 */
export function CollapsibleConfigSection({
  collapsed,
  summary,
  onToggleCollapsed,
  bodyClassName,
  children,
}: {
  collapsed: boolean;
  summary?: string;
  onToggleCollapsed: () => void;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="flex w-full items-center gap-1.5 px-3.5 py-1.5 text-left transition-colors hover:opacity-80"
      >
        <ChevronDown
          size={10}
          className={`shrink-0 text-[color-mix(in_srgb,var(--muted-foreground)_40%,transparent)] transition-transform ${collapsed ? "-rotate-90" : ""}`}
        />
        <span className="text-[12px] font-medium text-[color-mix(in_srgb,var(--muted-foreground)_55%,transparent)]">
          {t("Settings")}
        </span>
        {collapsed && summary && (
          <span className="min-w-0 truncate text-[12px] text-[color-mix(in_srgb,var(--muted-foreground)_30%,transparent)]">
            — {summary}
          </span>
        )}
      </button>
      {!collapsed && (
        <div className={bodyClassName ?? "px-3.5 pb-2.5"}>{children}</div>
      )}
    </div>
  );
}
