"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

import { PageCustomizationProvider } from "@/context/PageCustomizationContext";
import { AppHeader } from "./AppHeader";
import { AppRail } from "./AppRail";
import { CommandPalette, useCommandPalette } from "./CommandPalette";
import { MobileTabBar } from "./MobileTabBar";
import { isWorkspacePath } from "./nav-model";
import { useRailPreference } from "./shell-state";

/* Lets a list inside the phone drawer dismiss it after a click without every
   layout threading a callback down. Null outside AppShell, so `drawer?.close()`
   is a no-op there. */
const SidebarDrawerContext = createContext<{ close: () => void } | null>(null);

export function useSidebarDrawer() {
  return useContext(SidebarDrawerContext);
}

type Drawer = "rail" | "conversations" | null;

/**
 * The app frame (docs/design/spec/navigation-and-layout.md §3):
 *
 *   rail | [conversation column on chat] | header / page / [phone tab bar]
 *
 * ≥768px the rail is fixed at the left; it folds to icons during level-three
 * work (a book page, a mastery session, an open reader, a conversation) or
 * when the learner folds it. <768px the rail becomes a drawer opened from the
 * tab bar's "Menu", and the tab bar steps aside during level-three work.
 * The layout split is CSS (`md:`), so the first server paint is already right
 * on a phone; JS owns only what is stateful: the drawer and the fold.
 */
export default function AppShell({ sidebar, children }: { sidebar?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const working = isWorkspacePath(pathname);
  const [folded, setFolded] = useRailPreference();
  const [drawer, setDrawer] = useState<Drawer>(null);
  const palette = useCommandPalette();
  const close = useCallback(() => setDrawer(null), []);
  const conversations = Boolean(sidebar) && (pathname === "/chat" || pathname.startsWith("/chat/"));

  // Any route change hands the screen back to the content; compared during
  // render so the drawer never paints open over the new route.
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname);
    setDrawer(null);
  }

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
    <SidebarDrawerContext.Provider value={{ close }}>
      {/* dvh, not vh: iOS Safari's 100vh includes the retracted address bar. */}
      <div className="flex h-dvh overflow-hidden bg-[var(--background)]">
        <div className="shrink-0 max-md:hidden">
          <AppRail compact={working || folded} canExpand={!working} onToggle={() => setFolded(!folded)} />
        </div>
        {conversations ? <div className="shrink-0 max-md:hidden">{sidebar}</div> : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader
            onSearch={() => palette.setOpen(true)}
            onOpenConversations={conversations ? () => setDrawer("conversations") : undefined}
          />
          <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
          {working ? null : <MobileTabBar menuOpen={drawer === "rail"} onOpenMenu={() => setDrawer("rail")} />}
        </div>

        {drawer ? (
          <div className="md:hidden">
            <div onClick={close} aria-hidden className="fixed inset-0 z-40 bg-[var(--overlay)]" />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t(drawer === "rail" ? "Main navigation" : "Conversations") as string}
              className="dt-drawer fixed inset-y-0 left-0 z-50 flex max-w-[85vw] shadow-[var(--shadow-raised)]"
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
