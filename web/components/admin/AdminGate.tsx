"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuthStatus } from "@/hooks/useAuthStatus";

/** The administration is for administrators: anyone else opening an /admin address goes home
 *  (as the settings page sends learners from admin sections to General). The backend refuses
 *  their requests anyway; this only avoids an empty admin shell. */
export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { enabled, isAdmin, loading } = useAuthStatus();
  const allowed = enabled && isAdmin;
  useEffect(() => {
    if (!loading && !allowed) router.replace("/start");
  }, [allowed, loading, router]);
  if (loading || !allowed) return <div aria-busy="true" className="m-8 h-40 flex-1 animate-pulse rounded-xl bg-[var(--muted)]" />;
  return <>{children}</>;
}
