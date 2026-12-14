import { ThemeToggle } from "@/components/ThemeControls";
import { TutorFace } from "@/components/common/TutorFace";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="dt-auth min-h-screen flex flex-col items-center justify-center bg-[var(--background)] px-5 py-10">
      <div className="fixed bottom-5 right-5 z-40 rounded-full border border-border bg-card shadow-[var(--shadow-control)]">
        <ThemeToggle />
      </div>
      <div className="mb-6 flex -space-x-2.5" aria-hidden>
        {(["tutor", "guide", "solve", "quiz", "research", "viz", "reader"] as const).map(kind =>
          <TutorFace key={kind} kind={kind} size={58} className="size-11 rounded-full ring-4 ring-background sm:size-[58px]" />
        )}
      </div>
      {children}
    </div>
  );
}
