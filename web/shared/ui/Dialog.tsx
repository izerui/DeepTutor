"use client";

import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { IconButton } from "./IconButton";
import { cn } from "./styles";

const FOCUSABLE =
  'a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Open dialogs, the topmost last: Escape closes only that one. */
const stack: object[] = [];

export interface DialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  description?: string;
  footer?: ReactNode;
  /** Sits before the title, e.g. the warning mark of an irreversible act. */
  icon?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  closeLabel?: string;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  busy?: boolean;
  alert?: boolean;
  /** "right": a full-height panel at the right edge (the tutor, a form beside its list). */
  placement?: "center" | "right";
  /** Small buttons in the title row, before the close button. */
  actions?: ReactNode;
  /** Replaces the padded, scrolling body for content that scrolls on its own. */
  bodyClassName?: string;
  className?: string;
}

const widths = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Dialog({
  open,
  title,
  children,
  onClose,
  description,
  footer,
  icon,
  size = "md",
  closeLabel = "Close",
  closeOnBackdrop = true,
  closeOnEscape = true,
  busy = false,
  alert = false,
  placement = "center",
  actions,
  bodyClassName,
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const tokenRef = useRef<object | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      const root = dialogRef.current;
      const target =
        root?.querySelector<HTMLElement>("[data-autofocus]") ??
        root?.querySelector<HTMLElement>(FOCUSABLE) ??
        root;
      target?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const token = {};
    stack.push(token);
    tokenRef.current = token;
    return () => {
      stack.splice(stack.indexOf(token), 1);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !closeOnEscape || busy) return;
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (stack[stack.length - 1] !== tokenRef.current) return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [busy, closeOnEscape, onClose, open]);

  if (!open) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
    );
    if (focusable.length === 0) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && closeOnBackdrop && !busy) {
      onClose();
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex bg-[var(--overlay)]",
        placement === "right" ? "dt-fade-in justify-end" : "items-center justify-center p-4",
      )}
      onMouseDown={handleBackdrop}
    >
      <div
        ref={dialogRef}
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        aria-busy={busy || undefined}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex w-full flex-col overflow-hidden text-foreground",
          placement === "right"
            ? "dt-panel-in h-full max-w-[420px] border-l border-[var(--border-soft)] bg-[var(--card)] shadow-[var(--shadow-raised)]"
            : ["surface-raised max-h-[min(90vh,52rem)] rounded-lg border border-border", widths[size]],
          className,
        )}
      >
        <header className={placement === "right"
          ? "flex min-h-14 shrink-0 items-center gap-2.5 border-b border-[var(--border-soft)] py-2 pl-5 pr-3"
          : "flex items-start gap-3 px-5 pb-1 pt-[18px]"}>
          {icon}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className={cn("font-semibold leading-snug", placement === "right" ? "whitespace-nowrap text-[15px]" : ["text-[17px]", icon && "pt-1.5"])}>
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1 text-sm leading-5 text-muted-foreground"
              >
                {description}
              </p>
            ) : null}
          </div>
          {actions}
          <IconButton
            label={closeLabel}
            icon={<X aria-hidden className="h-4 w-4" />}
            size="sm"
            disabled={busy}
            onClick={onClose}
          />
        </header>
        <div className={bodyClassName ?? "min-h-0 flex-1 overflow-y-auto px-5 py-3.5 empty:hidden"}>
          {children}
        </div>
        {footer ? (
          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border-soft)] px-5 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
