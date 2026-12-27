import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import AppShell from "@/components/layout/AppShell";
import CapabilityGate from "@/components/access/CapabilityGate";

/** Settings sits in the app frame like every other page, with its own section
 *  column beside the rail (docs/design/spec/navigation-and-layout.md §3). */
export default function SettingsRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <AppShell>
        <CapabilityGate>{children}</CapabilityGate>
      </AppShell>
    </CapabilityAccessProvider>
  );
}
