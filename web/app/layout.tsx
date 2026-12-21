import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./fonts/noto-serif-sc.css";
import "./globals.css";
import "@/shared/ui/menu-popover.css";
import ThemeScript from "@/components/ThemeScript";
import ToastViewport from "@/components/common/ToastViewport";
import MotionProvider from "@/components/common/MotionProvider";
import RouteProgressLine from "@/components/common/RouteProgressLine";
import SettingsReturnTracker from "@/components/settings/SettingsReturnTracker";
import { WorkspaceNavigation } from "@/components/workspaces/WorkspaceNavigation";
import { AppShellProvider } from "@/context/AppShellContext";
import { I18nClientBridge } from "@/i18n/I18nClientBridge";
import { assetPath } from "@/lib/workspace-scope";

// Fonts ship with the repo (app/fonts, SIL OFL 1.1) so the build never reaches
// for Google Fonts, and the prototype loads the very same files (DESIGN.md
// "Typography"). Inter Tight is Latin-only: Chinese falls through to PingFang.
// The serif, 思源宋体 700, is declared in fonts/noto-serif-sc.css as 101
// unicode-range slices; a page downloads only the slices its characters need.
const fontSans = localFont({
  src: "./fonts/InterTight-Variable-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DeepTutor",
  description: "Agent-native intelligent learning companion",
  icons: {
    icon: [
      { url: assetPath("/favicon-16x16.png"), sizes: "16x16", type: "image/png" },
      { url: assetPath("/favicon-32x32.png"), sizes: "32x32", type: "image/png" },
    ],
    apple: assetPath("/apple-touch-icon.png"),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={fontSans.variable}
    >
      <head>
        <ThemeScript />
      </head>
      <body
        className="font-sans bg-[var(--background)] text-[var(--foreground)]"
        suppressHydrationWarning
      >
        <AppShellProvider>
          <SettingsReturnTracker />
          <WorkspaceNavigation />
          <RouteProgressLine />
          <MotionProvider>
            <I18nClientBridge>{children}</I18nClientBridge>
          </MotionProvider>
          <ToastViewport />
        </AppShellProvider>
      </body>
    </html>
  );
}
