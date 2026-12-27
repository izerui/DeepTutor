"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DESTINATIONS, destinationFor } from "@/components/layout/nav-model";
import { currentTutorFocus, onOpenTutor, openClosedTutorPane, selectedText, visibleTutorPane, type TutorOpening } from "@/lib/tutor-focus";

const TutorDrawer = dynamic(() => import("./TutorDrawer"), { ssr: false });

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
    // A study page keeps the tutor beside its text: that one answers instead.
    if (visibleTutorPane() || openClosedTutorPane(request)) return;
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
