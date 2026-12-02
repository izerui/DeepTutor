import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminSidebar } from "@/components/catalog/AdminNav";
import TopNav from "@/components/layout/TopNav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CapabilityAccessProvider>
      <div className="flex h-dvh flex-col bg-[var(--background)]">
        <div className="shrink-0 max-md:hidden">
          <TopNav />
        </div>
        <div className="flex min-h-0 flex-1">
          <AdminGate>
            <AdminSidebar />
            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</div>
          </AdminGate>
        </div>
      </div>
    </CapabilityAccessProvider>
  );
}
