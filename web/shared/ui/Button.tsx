"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "./styles";

export type ButtonVariant = "primary" | "secondary" | "danger" | "danger-solid" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-[var(--shadow-control)] enabled:hover:bg-[var(--primary-hover)]",
  secondary:
    "border border-border bg-card text-card-foreground shadow-[var(--shadow-control)] enabled:hover:bg-muted",
  danger:
    "border border-[var(--error-line)] bg-card text-destructive enabled:hover:bg-[var(--error-soft)]",
  "danger-solid":
    "bg-destructive text-destructive-foreground shadow-[var(--shadow-control)] enabled:hover:brightness-95",
  ghost:
    "text-muted-foreground hover:bg-muted hover:text-foreground active:bg-accent",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 rounded-sm px-3 text-sm",
  md: "min-h-10 rounded-sm px-4 text-sm",
  lg: "min-h-11 rounded-sm px-5 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      icon,
      children,
      className,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-[background-color,color,box-shadow,filter] duration-[var(--motion-fast)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "dt-action disabled:cursor-not-allowed disabled:opacity-50",
          variants[variant],
          sizes[size],
          className,
        )}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
        ) : (
          icon
        )}
        {children}
      </button>
    );
  },
);

export default Button;
