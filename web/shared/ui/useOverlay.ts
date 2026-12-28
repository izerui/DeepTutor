"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";

import { confirmAction } from "@/lib/confirm";
import { guardLeaving } from "@/lib/leave-guard";
import { pushLayer } from "@/lib/overlay-history";

const WRITTEN = 'input:not([type=search], [type=checkbox], [type=radio], [type=file], [type=range], [type=color], [type=button], [type=submit]), textarea, [contenteditable="true"]';
const SAVED = "dt:saved";
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLElement;
const textOf = (field: Field) => ("value" in field ? field.value : field.textContent ?? "");

/** What was written inside this element is saved now; closing need not ask about it. */
export function markSaved(element: Element | null | undefined): void {
  element?.dispatchEvent(new CustomEvent(SAVED, { bubbles: true }));
}

/** On a touch screen a focused text field brings up the keyboard over half the screen before one has read a word. */
export function firstFocus(target: HTMLElement | null | undefined, box: HTMLElement | null | undefined): void {
  if (!target) return;
  // A box one opens to type in (search) says so.
  const typing = target.dataset.autofocus !== "always" && target.matches(`${WRITTEN}, input[type=search]`) && window.matchMedia?.("(pointer: coarse)").matches;
  (typing ? box : target)?.focus({ preventScroll: true });
}

/**
 * What every layer over a page has in common: Escape and the back button close
 * the topmost one, and closing it by accident does not lose what was written in
 * it. Returns `dismiss`, for the ways out that say nothing about the text: the
 * cross, a press beside it. A button that says what it does calls `onClose`.
 *
 * "Written" is a text field whose content differs from when one entered it, on
 * whichever step or tab of the layer it was. `keeps` is for layers whose text is
 * saved elsewhere by now, or is only a filter. A form that knows better, because
 * it is more than text, says so with `data-unsaved`.
 */
export function useOverlay({
  open,
  onClose,
  box,
  busy = false,
  escape = true,
  back = true,
  keeps = false,
}: {
  open: boolean;
  onClose: () => void;
  box?: RefObject<HTMLElement | null>;
  /** Something is under way: it cannot be closed now. */
  busy?: boolean;
  escape?: boolean;
  back?: boolean;
  keeps?: boolean;
}): () => void {
  const { t } = useTranslation();
  const latest = useRef({ onClose, busy, keeps, t, box });
  useEffect(() => {
    latest.current = { onClose, busy, keeps, t, box };
  });
  // Each field entered: how it stood, and how it was last seen (its step may be gone).
  const entered = useRef(new Map<Field, { before: string; now: string }>());
  const asking = useRef(false);

  const unsaved = useCallback(() => {
    const now = latest.current;
    return Boolean(now.box?.current?.querySelector("[data-unsaved]")) ||
      !now.keeps && [...entered.current].some(([field, { before, now: last }]) => (field.isConnected ? textOf(field) : last) !== before);
  }, []);

  const dismiss = useCallback(() => {
    const now = latest.current;
    if (now.busy || asking.current) return;
    if (!unsaved()) {
      now.onClose();
      return;
    }
    asking.current = true;
    void confirmAction({
      title: now.t("What you wrote here is not saved"),
      body: now.t("Closing this loses it."),
      confirmLabel: now.t("Close without saving"),
      cancelLabel: now.t("Keep editing"),
    }).then((yes) => {
      asking.current = false;
      if (yes) latest.current.onClose();
    });
  }, [unsaved]);

  useEffect(() => {
    if (!open) return;
    const fields = entered.current;
    const root = box?.current;
    const fieldOf = (event: Event) => (event.target as Element | null)?.closest?.<HTMLElement>(WRITTEN);
    const enter = (event: Event) => {
      const field = fieldOf(event);
      if (field && !fields.has(field)) fields.set(field, { before: textOf(field), now: textOf(field) });
    };
    const write = (event: Event) => {
      const field = fieldOf(event);
      const seen = field && fields.get(field);
      if (seen) seen.now = textOf(field);
    };
    root?.addEventListener("focusin", enter);
    root?.addEventListener("beforeinput", enter);
    root?.addEventListener("input", write);
    const saved = () => fields.clear();
    root?.addEventListener(SAVED, saved);
    const lift = pushLayer(dismiss, { escape, back });
    // Leaving the page takes the layer with it, however one leaves.
    const unguard = guardLeaving({ unsaved });
    return () => {
      lift();
      unguard();
      root?.removeEventListener("focusin", enter);
      root?.removeEventListener("beforeinput", enter);
      root?.removeEventListener("input", write);
      root?.removeEventListener(SAVED, saved);
      fields.clear();
    };
  }, [back, box, dismiss, escape, open, unsaved]);
  return dismiss;
}
