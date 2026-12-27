import { AuthBrand } from "@/components/auth/AuthBrand";
import { ThemeToggle } from "@/components/ThemeControls";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="dt-auth">
      <AuthBrand />
      <main className="relative grid place-items-center px-6 py-10 max-[960px]:items-start max-[960px]:pt-8">
        {children}
        <div className="fixed bottom-5 right-5 z-40 rounded-sm border border-border bg-card shadow-[var(--shadow-control)]">
          <ThemeToggle />
        </div>
      </main>
    </div>
  );
}
