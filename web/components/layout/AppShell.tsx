"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { countStudyTime, studyWay } from "@/lib/study-time";
import { openTutor } from "@/lib/tutor-focus";
import { navigateTask } from "@/lib/workspace-scope";
import { PageCustomizationProvider } from "@/context/PageCustomizationContext";
import { AppHeader } from "./AppHeader";
import { AppRail } from "./AppRail";
import { CommandPalette, useCommandPalette } from "./CommandPalette";
import { useAreaAccess } from "./area-access";
import { MobileTabBar } from "./MobileTabBar";
import { isWorkspacePath } from "./nav-model";
import { useRailPreference } from "./shell-state";

/* Lets a list inside the phone drawer dismiss it after a click without every
   layout threading a callback down. Null outside AppShell, so `drawer?.close()`
   is a no-op there. */
const SidebarDrawerContext = createContext<{ close: () => void; openConversations: () => void } | null>(null);

export function useSidebarDrawer() {
  return useContext(SidebarDrawerContext);
}

type Drawer = "rail" | "conversations" | null;

/**
 * The app frame (docs/design/spec/navigation-and-layout.md §2):
 *
 *   rail | header / page [conversation column on chat] / [phone tab bar]
 *
 * ≥861px the rail is fixed at the left. It folds to icons when the learner
 * says so, and on its own while something is being studied — a book page, a
 * path's session, an open document — where the text needs the width; one
 * click opens it there too. Below that it becomes a drawer
 * opened from the header's menu button. The chat's conversations are the page's
 * right column, like a list page's detail; below 1081px they slide in from the
 * right. Phones (<640px) also get the tab bar,
 * which steps aside while something is being studied. The split is CSS (`rail:`), so the first server paint is
 * already right on a phone; JS owns only the drawer and the fold.
 */
export default function AppShell({ sidebar, children }: { sidebar?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const working = isWorkspacePath(pathname);
  const [folded, setFolded] = useRailPreference();
  // While something is being studied the rail starts folded; opening it holds until one leaves the work.
  const [openAtWork, setOpenAtWork] = useState(false);
  const [drawer, setDrawer] = useState<Drawer>(null);
  // A conversation has its list at the right, so nothing competes with the rail there.
  const tight = working && !/^\/(chat|partners)\//.test(pathname);
  const compact = tight ? !openAtWork : folded;
  const palette = useCommandPalette();
  const drawerActions = useMemo(() => ({ close: () => setDrawer(null), openConversations: () => setDrawer("conversations") }), []);
  const { close } = drawerActions;
  const conversations = Boolean(sidebar) && (pathname === "/chat" || pathname.startsWith("/chat/"));

  // Any route change hands the screen back to the content; compared during
  // render so the drawer never paints open over the new route.
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname);
    setDrawer(null);
    if (!working) setOpenAtWork(false);
  }

  // ⌘J asks the tutor from anywhere, beside the page one is on. The chat page
  // is that conversation already; without AI it explains what is missing.
  const { landing } = useAreaAccess();
  const tutorHere = pathname !== "/chat" && !pathname.startsWith("/chat/") && Boolean(landing("chat"));
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.key.toLowerCase() !== "j") return;
      event.preventDefault();
      const composer = document.querySelector<HTMLElement>("main textarea");
      if (tutorHere) openTutor({ toggle: true });
      else if (pathname.startsWith("/chat") && composer) composer.focus();
      else navigateTask("/chat", router.push);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, router.push, tutorHere]);

  const way = studyWay(pathname);
  useEffect(() => (way ? countStudyTime(way) : undefined), [way]);

  useEffect(() => {
    if (!drawer) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawer]);

  // The provider sits here, not in one route group's layout: the rail reads
  // which ways to learn the learner hid, on every page that shows it.
  return (
    <PageCustomizationProvider>
    <SidebarDrawerContext.Provider value={drawerActions}>
      {/* dvh, not vh: iOS Safari's 100vh includes the retracted address bar. */}
      <div className="flex h-dvh overflow-hidden bg-[var(--background)]">
        <div className="shrink-0 max-rail:hidden">
          <AppRail compact={compact} canExpand onToggle={() => (tight ? setOpenAtWork(compact) : setFolded(!folded))} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader
            onSearch={() => palette.setOpen(true)}
            onOpenMenu={() => setDrawer("rail")}
          />
          <div className="dt-scene flex min-h-0 flex-1">
            <main className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</main>
            {conversations ? <div className="dt-conversations max-side:hidden">{sidebar}</div> : null}
          </div>
          {working ? null : <MobileTabBar />}
        </div>

        {drawer ? (
          <div className={drawer === "rail" ? "rail:hidden" : "side:hidden"}>
            <div onClick={close} aria-hidden className="fixed inset-0 z-40 bg-[var(--overlay)]" />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t(drawer === "rail" ? "Main navigation" : "Conversations") as string}
              className={`fixed inset-y-0 z-50 flex max-w-[85vw] shadow-[var(--shadow-raised)] ${drawer === "rail" ? "dt-drawer left-0" : "dt-panel-in right-0 bg-[var(--card)]"}`}
            >
              {drawer === "rail" ? <AppRail compact={false} canExpand={false} onNavigate={close} /> : sidebar}
            </div>
          </div>
        ) : null}
        <CommandPalette open={palette.open} onClose={() => palette.setOpen(false)} />
      </div>
    </SidebarDrawerContext.Provider>
    </PageCustomizationProvider>
  );
}
