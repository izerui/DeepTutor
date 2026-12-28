"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { Fragment, useState, type ReactNode } from "react";

import { cn } from "./styles";
import Tooltip from "./Tooltip";
import { useMenuPopover } from "./useMenuPopover";

export interface MoreMenuItem {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  /** A link opens a route; otherwise `onSelect` runs and the menu closes. */
  href?: string;
  onSelect?: () => void;
  /** Destructive items go last and read in the destructive colour. */
  danger?: boolean;
  disabled?: boolean;
  testId?: string;
}

/**
 * The page's "⋯" menu (docs/design/spec/navigation-and-layout.md §4): the
 * rarer actions of a header or a row, destructive ones last. Items that are
 * `false`/`null` are skipped so callers can list them conditionally; nothing
 * renders when no item is left.
 */
export function MoreMenu({
  label,
  items,
  className,
  testId,
}: {
  label: string;
  items: Array<MoreMenuItem | false | null | undefined>;
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useMenuPopover<HTMLDivElement>(open, setOpen);
  const list = items.filter(Boolean) as MoreMenuItem[];
  if (!list.length) return null;
  const ordered = [...list.filter((item) => !item.danger), ...list.filter((item) => item.danger)];
  const firstDanger = ordered.findIndex((item) => item.danger);

  return (
    <div ref={rootRef} className={cn("relative inline-flex", className)}>
      <Tooltip label={label}>
        <button
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          data-testid={testId}
          onClick={() => setOpen((value) => !value)}
          className="dt-hit dt-action inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          <MoreHorizontal size={16} aria-hidden />
        </button>
      </Tooltip>
      {open && (
        <div role="menu" aria-label={label} className="dt-popover !left-auto right-0 w-max min-w-44 max-w-72 [transform-origin:top_right]">
          {ordered.map((item, index) => {
            const body = (
              <>
                {item.icon}
                <span className="min-w-0 truncate">{item.label}</span>
              </>
            );
            const itemClass = cn("dt-menu-item", item.danger && "!text-[var(--destructive)]", item.disabled && "pointer-events-none opacity-50");
            return (
              <Fragment key={item.key}>
                {index === firstDanger && index > 0 && <div className="dt-menu-divider" role="separator" />}
                {item.href ? (
                  <Link role="menuitem" href={item.href} className={itemClass} data-testid={item.testId} onClick={() => setOpen(false)}>
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={itemClass}
                    data-testid={item.testId}
                    onClick={() => {
                      setOpen(false);
                      item.onSelect?.();
                    }}
                  >
                    {body}
                  </button>
                )}
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
