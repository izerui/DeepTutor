"use client";

import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Body content — plain text or richer markup (e.g. an avatar row). */
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** "danger" renders a red confirm button for destructive actions. */
  tone?: "default" | "danger";
  /** Disables the buttons and swaps the confirm label while pending. */
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * A question whose answer the page itself tracks (it stays up while the work
 * runs). For a plain yes or no, ask with `confirmAction()` instead. The cancel
 * button takes the first focus, so a stray Enter never does the damage.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  tone = "default",
  busy = false,
  busyLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      alert
      size="sm"
      title={title}
      busy={busy}
      closeLabel={t("Close") as string}
      onClose={onCancel}
      icon={tone === "danger" ? <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--error-soft)] text-[var(--destructive)]"><TriangleAlert size={16} strokeWidth={1.8} aria-hidden="true" /></span> : undefined}
      footer={
        <>
          <Button variant="secondary" data-autofocus="" disabled={busy} onClick={onCancel}>{cancelLabel ?? t("Cancel")}</Button>
          <Button variant={tone === "danger" ? "danger-solid" : "primary"} disabled={busy} onClick={onConfirm}>{busy ? (busyLabel ?? confirmLabel) : confirmLabel}</Button>
        </>
      }
    >
      {children ? <div className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">{children}</div> : null}
    </Dialog>
  );
}
