"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

/**
 * Renders the toast stack at the bottom centre as the prototype's pills
 * (primary for news, destructive for errors). Mounted once at the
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
      className="dt-toast-stack"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-leaving={leaving.has(toast.id) || undefined}
          data-tone={toast.tone}
          className="dt-toast"
        >
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="-mr-1.5 shrink-0 rounded-full p-1 opacity-70 transition-opacity hover:opacity-100"
            aria-label={t("Dismiss")}
          >
            <X size={14} strokeWidth={1.8} />
          </button>
        </div>
      ))}
    </div>
  );
}
