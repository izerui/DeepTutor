"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { firstFocus, useOverlay } from "@/shared/ui/useOverlay";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  titleIcon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: "sm" | "md" | "lg" | "xl";
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  /** What is typed in it is saved elsewhere, or is only a filter: closing need not ask. */
  keeps?: boolean;
  /** Something is under way: it cannot be closed now. */
  busy?: boolean;
  showCloseButton?: boolean;
  /** ``right``: a panel sliding in from the right edge (prototype ``.drawer``). */
  placement?: "center" | "right";
}

const widthClasses = {
  sm: "w-[400px] max-w-[calc(100vw-2rem)]",
  md: "w-[500px] max-w-[calc(100vw-2rem)]",
  lg: "w-[600px] max-w-[calc(100vw-2rem)]",
  xl: "w-[800px] max-w-[calc(100vw-2rem)]",
};

const FOCUSABLE_SELECTOR =
  'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/**
 * Shared Modal base component.
 *
 * Provides the full dialog-behavior contract: Escape close, optional
 * backdrop click close, body scroll lock, role=dialog + aria-modal, initial
 * focus into the dialog, focus restoration on close, and a focus trap that
 * keeps Tab cycling inside the dialog. The contract matches PickerShell so
 * Modal and the picker overlays behave the same way from an a11y / keyboard
 * perspective.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  titleIcon,
  children,
  footer,
  width = "md",
  closeOnBackdrop = true,
  closeOnEscape = true,
  keeps = false,
  busy = false,
  showCloseButton = true,
  placement = "center",
}: ModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const dismiss = useOverlay({ open: isOpen, onClose, box: dialogRef, busy, escape: closeOnEscape, keeps });

  // Body scroll lock + remember trigger for focus restoration on close.
  useEffect(() => {
    if (!isOpen) return;
    previouslyFocusedRef.current =
      (document.activeElement as HTMLElement | null) ?? null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Initial focus on the next frame so the dialog DOM is settled.
  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => {
      const node = dialogRef.current;
      if (!node) return;
      const explicit = node.querySelector<HTMLElement>("[data-autofocus]");
      const target =
        explicit ?? node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocus(target, node);
    });
    return () => window.cancelAnimationFrame(id);
  }, [isOpen]);

  // Restore focus to the trigger on close.
  useEffect(() => {
    if (isOpen) return;
    const trigger = previouslyFocusedRef.current;
    if (trigger && document.contains(trigger)) {
      trigger.focus();
    }
    previouslyFocusedRef.current = null;
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const node = dialogRef.current;
    if (!node) return;
    const focusables = Array.from(
      node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleBackdropMouseDown = (e: React.MouseEvent) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      dismiss();
    }
  };

  const hasTitle = !!title || !!titleIcon;

  return (
    <div
      // mousedown rather than click so dragging out of an input doesn't
      // accidentally close on mouseup.
      onMouseDown={handleBackdropMouseDown}
      className={
        placement === "right"
          ? "fixed inset-0 z-50 flex justify-end bg-[var(--overlay)] animate-in fade-in"
          : "fixed inset-0 bg-[var(--overlay)] backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in"
      }
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-label={hasTitle ? undefined : (title ?? t("Dialog"))}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onMouseDown={(e) => e.stopPropagation()}
        className={
          placement === "right"
            ? "flex h-full w-[420px] max-w-full flex-col border-l border-[var(--border)] bg-[var(--card)] shadow-2xl animate-drawer-in"
            : `bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-2xl ${widthClasses[width]} max-h-[90vh] flex flex-col animate-in zoom-in-95`
        }
      >
        {/* Header */}
        {(hasTitle || showCloseButton) && (
          <div className="p-4 border-b border-[var(--border)] flex items-center justify-between shrink-0">
            <h3
              id={titleId}
              className="font-semibold text-[var(--foreground)] flex items-center gap-2"
            >
              {titleIcon}
              {title}
            </h3>
            {showCloseButton ? (
              <button
                type="button"
                disabled={busy}
                onClick={dismiss}
                aria-label={t("Close")}
                className="flex h-9 w-9 items-center justify-center rounded-sm p-1 transition-colors hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <X className="w-5 h-5 text-[var(--muted-foreground)]" />
              </button>
            ) : (
              <div />
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="p-4 border-t border-[var(--border)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
