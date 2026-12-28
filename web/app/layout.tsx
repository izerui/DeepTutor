import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "@/shared/ui/menu-popover.css";
import ThemeScript from "@/components/ThemeScript";
import BatchHost from "@/components/common/BatchHost";
import ConfirmHost from "@/components/common/ConfirmHost";
import TutorDrawerHost from "@/components/tutor/TutorDrawerHost";
import ToastViewport from "@/components/common/ToastViewport";
import MotionProvider from "@/components/common/MotionProvider";
import { PhoneInputZoom } from "@/components/common/PhoneInputZoom";
import RouteProgressLine from "@/components/common/RouteProgressLine";
import { DocumentTitle } from "@/components/layout/PageTitle";
import { WorkspaceNavigation } from "@/components/workspaces/WorkspaceNavigation";
import { AppShellProvider } from "@/context/AppShellContext";
import { I18nClientBridge } from "@/i18n/I18nClientBridge";
import { assetPath } from "@/lib/workspace-scope";

// Fonts ship with the repo (app/fonts, SIL OFL 1.1) so the build never reaches
// for Google Fonts, and the prototype loads the very same files (DESIGN.md
// "Typography"). Geist has no Chinese: that falls through to the system sans.
const fontSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});
const fontMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  weight: "100 900",
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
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
      className={`${fontSans.variable} ${fontMono.variable}`}
    >
      <head>
        <ThemeScript />
      </head>
      <body
        className="font-sans bg-[var(--background)] text-[var(--foreground)]"
        suppressHydrationWarning
      >
        <AppShellProvider>
          <WorkspaceNavigation />
          <RouteProgressLine />
          <PhoneInputZoom />
          <MotionProvider>
            <I18nClientBridge>
              <DocumentTitle />
              {children}
            </I18nClientBridge>
          </MotionProvider>
          <ToastViewport />
          <TutorDrawerHost />
          <BatchHost />
          <ConfirmHost />
        </AppShellProvider>
      </body>
    </html>
  );
}
