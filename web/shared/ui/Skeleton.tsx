import type { HTMLAttributes } from "react";
import { cn } from "./styles";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      data-loading-skeleton=""
      className={cn("animate-pulse rounded-sm bg-muted", className)}
      {...props}
    />
  );
}
