"use client";

import { TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { setConfirmHost, type ConfirmRequest } from "@/lib/confirm";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";

/** Draws the questions asked through `confirmAction()`, one at a time. */
export default function ConfirmHost() {
  const { t } = useTranslation();
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [typed, setTyped] = useState("");
  const settle = useRef<((yes: boolean) => void) | null>(null);

  useEffect(() => {
    setConfirmHost((next) => new Promise((resolve) => {
      // A second question replaces the first, which counts as "no".
      settle.current?.(false);
      settle.current = resolve;
      setTyped("");
      setRequest(next);
    }));
    return () => setConfirmHost(null);
  }, []);
  const answer = useCallback((yes: boolean) => {
    settle.current?.(yes);
    settle.current = null;
    setRequest(null);
  }, []);
  const refuse = useCallback(() => answer(false), [answer]);

  if (!request) return null;
  const danger = request.danger !== false;
  const blocked = Boolean(request.requireText) && typed.trim() !== request.requireText?.trim();
  return (
    <Dialog
      open
      alert
      size="sm"
      title={request.title}
      closeLabel={t("Cancel") as string}
      onClose={refuse}
      keeps
      icon={danger ? <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--error-soft)] text-[var(--destructive)]"><TriangleAlert size={16} strokeWidth={1.8} aria-hidden="true" /></span> : undefined}
      footer={
        <>
          <Button variant="secondary" data-autofocus={request.requireText ? undefined : ""} onClick={refuse}>{request.cancelLabel ?? t("Cancel")}</Button>
          <Button variant={danger ? "danger-solid" : "primary"} disabled={blocked} onClick={() => answer(true)}>{request.confirmLabel}</Button>
        </>
      }
    >
      {request.body ? <p className="whitespace-pre-line text-[14px] leading-relaxed text-[var(--ink-secondary)]">{request.body}</p> : null}
      {request.requireText ? (
        <label className="mt-3 block text-[13px] text-[var(--muted-foreground)]">
          {t("Type “{{name}}” to go on", { name: request.requireText })}
          <input data-autofocus value={typed} onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && !blocked && !event.nativeEvent.isComposing) answer(true); }}
            className="mt-1.5 h-9 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px] text-[var(--foreground)]" />
        </label>
      ) : null}
    </Dialog>
  );
}
