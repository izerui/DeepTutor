"use client";

import { useEffect, useRef, type RefObject } from "react";

import { firstFocus, useOverlay } from "@/shared/ui/useOverlay";

const FOCUSABLE = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/** Escape and back, focus trap, initial focus, and focus restoration for app dialogs. `dismiss` is for the cross and the press beside it. */
export function useModalDialog(
  onClose: () => void,
  closeDisabled = false,
  returnFocusRef?: RefObject<HTMLElement | null>,
): { dialogRef: RefObject<HTMLDivElement | null>; dismiss: () => void } {
  const dialogRef = useRef<HTMLDivElement>(null);
  const dismiss = useOverlay({ open: true, onClose, box: dialogRef, busy: closeDisabled });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const returnFocus = returnFocusRef?.current ?? previousFocus;
    let disposed = false;
    queueMicrotask(() => {
      if (disposed) return;
      const first =
        dialog.querySelector<HTMLElement>("[data-modal-initial-focus]") ??
        dialog.querySelector<HTMLElement>(FOCUSABLE);
      firstFocus(first ?? dialog, dialog);
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable.at(-1) ?? first;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      disposed = true;
      document.removeEventListener("keydown", onKeyDown);
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, [returnFocusRef]);

  return { dialogRef, dismiss };
}
