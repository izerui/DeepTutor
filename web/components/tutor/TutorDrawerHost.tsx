"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DESTINATIONS, destinationFor } from "@/components/layout/nav-model";
import { currentTutorFocus, onOpenTutor, type TutorOpening } from "@/lib/tutor-focus";

const TutorDrawer = dynamic(() => import("./TutorDrawer"), { ssr: false });

/** What the learner marked on the page; what they typed in a field does not count. */
function selectedText(): string {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return "";
  const node = selection.anchorNode;
  const element = node instanceof Element ? node : node?.parentElement;
  if (!element?.closest("main") || element.closest("input, textarea, [contenteditable='true']")) return "";
  return selection.toString().trim();
}

/**
 * Mounted once in the root layout, above every page's own chat runtime, so an
 * answer keeps arriving while the learner closes the drawer or changes page.
 * The conversation code loads the first time it is asked for.
 */
export default function TutorDrawerHost() {
  const pathname = usePathname();
  const [opening, setOpening] = useState<TutorOpening | null>(null);
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const serial = useRef(0);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  useEffect(() => onOpenTutor((request) => {
    if (request.toggle && openRef.current) {
      setOpen(false);
      return;
    }
    const marked = request.focus ? "" : selectedText();
    const focus = request.focus ?? currentTutorFocus();
    serial.current += 1;
    setOpening({
      id: serial.current,
      prompt: request.prompt ?? "",
      focus: marked ? { title: focus?.title ?? "", detail: marked } : focus,
      page: (destinationFor(window.location.pathname) ?? destinationFor(pathname) ?? DESTINATIONS.desk).label,
    });
    setOpen(true);
  }), [pathname]);
  return opening ? <TutorDrawer opening={opening} open={open} onClose={close} /> : null;
}
