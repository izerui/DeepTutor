"use client";

import { Suspense, useCallback, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import { AUTH_INPUT, AuthField, AuthModeSwitch, AuthNote, PasswordInput } from "@/components/auth/AuthCard";
import { login, fetchAuthStatus, checkIsFirstUser } from "@/lib/auth";
import { browserPath } from "@/lib/workspace-scope";
import {
  inheritLoginHash,
  normalizeInternalReturnPath,
} from "@/shared/auth/return-url";
import { PageTitle } from "@/components/layout/PageTitle";

function LoginPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = normalizeInternalReturnPath(searchParams.get("next"));
  const resolvedNext = useCallback(
    () =>
      inheritLoginHash(
        next,
        typeof window === "undefined" ? "" : window.location.hash,
      ),
    [next],
  );

  const registered = searchParams.get("registered") === "1";
  const registerQuery = new URLSearchParams();
  if (next && next !== "/") registerQuery.set("next", next);
  const registerHref = registerQuery.size ? `/register?${registerQuery}` : "/register";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If already authenticated, skip login
    fetchAuthStatus().then((status) => {
      if (status?.authenticated) {
        router.replace(resolvedNext());
        return;
      }
      // No users registered yet — send straight to the registration page
      checkIsFirstUser().then((first) => {
        if (first) router.replace("/register");
      });
    });
  }, [router, resolvedNext]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(username, password);

    if (result.ok) {
      // Account changes must discard providers, module caches and router state.
      // A password an admin assigned is temporary by definition — send the
      // owner straight to the form rather than letting them settle in with it.
      window.location.replace(
        browserPath(result.mustChangePassword ? "/profile" : resolvedNext()),
      );
    } else {
      setError(result.error ?? t("Login failed"));
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[380px]">
      <div className="mb-6">
        <PageTitle className="text-[var(--foreground)]">{t("Welcome back to DeepTutor")}</PageTitle>
        <p className="mt-1.5 text-[15px] text-[var(--muted-foreground)]">
          {t("Sign in to pick up yesterday's reviews and mastery paths.")}
        </p>
      </div>

      <div>
        <AuthModeSwitch mode="login" next={next} />
        {registered && (
          <AuthNote tone="info" icon={<CheckCircle2 size={16} strokeWidth={1.8} className="text-success" aria-hidden />}>
            {t("Account created! Sign in to continue.")}
          </AuthNote>
        )}
        {error && <AuthNote tone="bad">{error}</AuthNote>}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <AuthField id="username" label={t("Email or username")}>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={AUTH_INPUT}
              placeholder="you@example.com"
            />
          </AuthField>
          <AuthField id="password" label={t("Password")}>
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
          </AuthField>
          <button
            type="submit"
            disabled={loading}
            className="dt-action mt-1.5 w-full rounded-sm bg-[var(--primary)] px-4 text-[15px] font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed"
          >
            {loading ? t("Signing in…") : t("Sign in")}
          </button>
        </form>
        <p className="mt-3.5 text-center text-[13px] text-[var(--muted-foreground)]">
          {t("Don't have an account?")}{" "}
          <Link href={registerHref} className="font-medium text-[var(--primary)] hover:underline">
            {t("Create one")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-sm text-center text-sm text-[var(--muted-foreground)]">
          {t("Loading sign in...")}
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
