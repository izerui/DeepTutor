"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";

/**
 * Pieces of the sign-in / sign-up card in docs/design/prototype/login.html:
 * the mode switch, the labelled fields, the password field that can be shown,
 * and the notes above the form.
 */

export const AUTH_INPUT =
  "h-11 w-full rounded-sm border border-[var(--border)] bg-[var(--card)] px-3.5 text-[15px] text-[var(--foreground)] shadow-[var(--shadow-control)] outline-none transition-colors placeholder:text-[var(--muted-foreground)]";

/** "Sign in | Sign up": two links styled as a segmented control, keeping `next`. */
export function AuthModeSwitch({ mode, next }: { mode: "login" | "register"; next?: string | null }) {
  const { t } = useTranslation();
  const query = next && next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  const modes = [
    ["login", "/login", t("Sign in")],
    ["register", "/register", t("Sign up")],
  ] as const;
  return (
    <nav aria-label={t("Sign in or sign up") as string} className="dt-segment mb-5 flex w-full gap-0.5 rounded-sm bg-[var(--surface-hover)] p-[3px]">
      {modes.map(([key, path, label]) => (
        <Link
          key={key}
          href={`${path}${query}`}
          aria-current={mode === key ? "page" : undefined}
          className={`flex h-[34px] flex-1 items-center justify-center text-[14px] font-medium transition-colors ${
            mode === key ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AuthField({ id, label, aside, children }: { id: string; label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[13px] text-[var(--muted-foreground)]">{label}</label>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** A password input with the prototype's eye button to show what was typed. */
export function PasswordInput(props: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={props.id}
        type={shown ? "text" : "password"}
        autoComplete={props.autoComplete}
        required
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder={props.placeholder}
        className={`${AUTH_INPUT} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-label={(shown ? t("Hide password") : t("Show password")) as string}
        className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
      >
        {shown ? <EyeOff size={17} strokeWidth={1.8} aria-hidden /> : <Eye size={17} strokeWidth={1.8} aria-hidden />}
      </button>
    </div>
  );
}

/** The coloured notes above the form: info, warning and error. */
export function AuthNote({ tone, icon, children }: { tone: "info" | "warn" | "bad"; icon?: ReactNode; children: ReactNode }) {
  const tones = {
    info: "bg-[var(--surface-hover)] text-[var(--foreground)]",
    warn: "bg-[var(--warning-surface)] text-[var(--warning-foreground)]",
    bad: "bg-destructive-soft text-destructive",
  } as const;
  return (
    <div role={tone === "bad" ? "alert" : undefined} className={`mb-4 flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed ${tones[tone]}`}>
      <span className="mt-0.5 shrink-0">{icon ?? <AlertTriangle size={16} strokeWidth={1.8} aria-hidden />}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
