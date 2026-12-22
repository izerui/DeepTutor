import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import CapabilityGate from "@/components/access/CapabilityGate";

/** Settings is a focused area with its own section navigation and a
 *  "Back to app" link (docs/design/spec/navigation-and-layout.md, layout E),
 *  so it does not sit inside the app rail. */
export default function SettingsRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <CapabilityGate>{children}</CapabilityGate>
    </CapabilityAccessProvider>
  );
}
