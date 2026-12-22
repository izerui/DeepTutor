import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminSidebar } from "@/components/catalog/AdminNav";
import AppShell from "@/components/layout/AppShell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <AppShell>
        <div className="flex h-full min-h-0">
          <AdminGate>
            <AdminSidebar />
            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</div>
          </AdminGate>
        </div>
      </AppShell>
    </CapabilityAccessProvider>
  );
}
