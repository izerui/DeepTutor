import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import CapabilityGate from "@/components/access/CapabilityGate";
import TopNav from "@/components/layout/TopNav";

/** Settings owns its section navigation; on desktop the shared top
 *  navigation sits above it (SettingsMain is offset by its 60px height). */
export default function SettingsRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <div className="fixed inset-x-0 top-0 z-30 max-md:hidden">
        <TopNav />
      </div>
      <CapabilityGate>{children}</CapabilityGate>
    </CapabilityAccessProvider>
  );
}
