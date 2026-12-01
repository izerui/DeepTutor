import { CapabilityAccessProvider } from "@/components/access/CapabilityAccessContext";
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
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </CapabilityAccessProvider>
  );
}
