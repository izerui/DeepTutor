"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

/**
 * Renders the toast stack in the bottom-right. Mounted once at the
 * workspace layout level — every call to `notify()` from anywhere in the
 * app appears here.
 *
 * Each toast lives for its own `durationMs`, then auto-dismisses. Users
 * can also dismiss manually via the X button. The viewport itself is
 * `aria-live="polite"` so assistive tech announces new toasts as they
 * arrive, without barging in on whatever the user was reading.
 */
// Matches the 160ms exit in docs/design/spec/motion.md (`.dt-toast[data-leaving]`).
const EXIT_MS = 160;

export default function ToastViewport() {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Notification[]>([]);
  const [leaving, setLeaving] = useState<ReadonlySet<number>>(() => new Set());

  // Mark the toast as leaving, let the exit play, then drop it.
  const dismiss = useCallback((id: number) => {
    setLeaving((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      setLeaving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, EXIT_MS);
  }, []);

  useEffect(() => {
    return subscribeNotifications((toast) => {
      setToasts((prev) => [...prev, toast]);
      // The listener stays alive for the component's life; the timer is
      // collected after it fires.
      window.setTimeout(() => dismiss(toast.id), toast.durationMs);
    });
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-6 right-6 z-[200] flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-leaving={leaving.has(toast.id) || undefined}
          className={`dt-toast pointer-events-auto flex max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-lg backdrop-blur-md ${toneClass(
            toast.tone,
          )}`}
        >
          <span className="flex-1 text-[13px] leading-relaxed">
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="rounded-xs p-0.5 opacity-60 transition-opacity hover:opacity-100"
            aria-label={t("Dismiss")}
          >
            <X size={14} strokeWidth={1.8} />
          </button>
        </div>
      ))}
    </div>
  );
}

function toneClass(tone: Notification["tone"]): string {
  switch (tone) {
    case "error":
      return "border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-[var(--destructive)]";
    case "success":
      return "border-success-line bg-success-surface text-success-foreground";
    default:
      return "border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_95%,transparent)] text-[var(--foreground)]";
  }
}
