import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import { AdminGate } from "@/components/admin/AdminGate";
import AppShell from "@/components/layout/AppShell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <AppShell>
        <AdminGate>{children}</AdminGate>
      </AppShell>
    </CapabilityAccessProvider>
  );
}
