import type { ReactNode } from "react";
import { Skeleton } from "./Skeleton";

export function LoadingRows({
  count = 2,
  className = "space-y-3",
  children,
}: {
  count?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div aria-busy="true" className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-hidden="true">{children}</div>
      ))}
    </div>
  );
}

export function LoadingCard({ lines = 1 }: { lines?: number }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <Skeleton className="h-3.5 w-5/12 animate-none" />
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className="h-2.5 w-10/12 animate-none last:w-7/12" />
      ))}
    </div>
  );
}
