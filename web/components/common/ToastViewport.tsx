"use client";

import { Check, CircleAlert, Info, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { subscribeNotifications, type Notification } from "@/lib/notifications";

/**
 * Renders the messages at the bottom centre: a dark bar, an icon, and at
 * most one shortcut (taking a change back). Mounted once at the
 * workspace layout level — every call to `notify()` from anywhere in the
 * app appears here.
 *
 * Each lives for its own `durationMs`, then leaves by itself — but not while
 * the pointer or the keyboard is on it, so a shortcut never slips away. Users
 * can also dismiss manually via the X button. The viewport itself is
 * `aria-live="polite"` so assistive tech announces new toasts as they
 * arrive, without barging in on whatever the user was reading.
 */
// Matches the 160ms exit in docs/design/spec/motion.md (`.dt-toast[data-leaving]`).
const EXIT_MS = 160;

function ToneIcon({ tone }: { tone: Notification["tone"] }) {
  const Icon = tone === "success" ? Check : tone === "error" ? CircleAlert : Info;
  return <Icon size={16} strokeWidth={2} aria-hidden="true" className={`shrink-0 ${tone === "success" ? "text-[var(--success-on-dark)]" : tone === "error" ? "" : "text-[var(--on-dark-muted)]"}`} />;
}

export default function ToastViewport() {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Notification[]>([]);
  const [leaving, setLeaving] = useState<ReadonlySet<number>>(() => new Set());
  const held = useRef(false);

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
      const leave = () => (held.current ? window.setTimeout(leave, 1000) : dismiss(toast.id));
      window.setTimeout(leave, toast.durationMs);
    });
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      onPointerEnter={() => { held.current = true; }}
      onPointerLeave={() => { held.current = false; }}
      onFocus={() => { held.current = true; }}
      onBlur={() => { held.current = false; }}
      className="dt-toast-stack"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-leaving={leaving.has(toast.id) || undefined}
          data-tone={toast.tone}
          className="dt-toast"
        >
          <ToneIcon tone={toast.tone} />
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              className="dt-toast-action"
              onClick={() => {
                held.current = false;
                dismiss(toast.id);
                toast.action?.run();
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => { held.current = false; dismiss(toast.id); }}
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
