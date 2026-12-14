"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Lock, ShieldCheck } from "lucide-react";
import { AUTH_INPUT, AuthField, AuthModeSwitch, AuthNote, PasswordInput } from "@/components/auth/AuthCard";
import { register, checkIsFirstUser, fetchAuthStatus, fetchRegistrationOpen } from "@/lib/auth";
import { normalizeInternalReturnPath } from "@/shared/auth/return-url";

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterPageContent />
    </Suspense>
  );
}

function RegisterPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const next = rawNext ? normalizeInternalReturnPath(rawNext) : "";
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";
  const [open, setOpen] = useState<boolean | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isFirst, setIsFirst] = useState(false);
  const [checkingFirst, setCheckingFirst] = useState(true);

  useEffect(() => {
    // Redirect if already logged in
    fetchAuthStatus().then((status) => {
      if (status?.authenticated) router.replace("/");
    });

    // Check if this will be the first (admin) user
    checkIsFirstUser().then((first) => {
      setIsFirst(first);
      setCheckingFirst(false);
    });
    fetchRegistrationOpen().then(setOpen);
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError(t("Passwords do not match"));
      return;
    }

    setLoading(true);
    const result = await register(username, password);

    if (result.ok) {
      router.replace(`/login?registered=1${next ? `&next=${encodeURIComponent(next)}` : ""}`);
    } else {
      setError(result.error ?? t("Registration failed"));
      setLoading(false);
    }
  }

  const closed = !checkingFirst && !isFirst && open === false;
  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 text-center">
        <h1 className="font-serif text-[var(--foreground)]">{t("Create your account")}</h1>
        <p className="mt-2 text-[16px] text-[var(--muted-foreground)]">
          {t("After signing up you get your own learning space, subjects and tutors.")}
        </p>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-7 pb-[26px] pt-6">
        <AuthModeSwitch mode="register" next={next} />
        {closed ? (
          <AuthNote tone="warn" icon={<Lock size={16} strokeWidth={1.8} aria-hidden />}>
            {t("Registration is closed. Ask an administrator for an account.")}
          </AuthNote>
        ) : (
          <>
            {!checkingFirst && isFirst && (
              <AuthNote tone="info" icon={<ShieldCheck size={16} strokeWidth={1.8} aria-hidden />}>
                <strong>{t("First user:")}</strong>{" "}
                {t("You will be granted admin privileges and can manage other users from the admin dashboard.")}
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
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                  placeholder={t("At least 8 characters") as string}
                />
              </AuthField>
              <AuthField id="confirmPassword" label={t("Confirm password")}>
                <PasswordInput id="confirmPassword" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
              </AuthField>
              <button
                type="submit"
                disabled={loading}
                className="mt-1.5 w-full bg-[var(--primary)] px-4 text-[15px] font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed"
              >
                {loading ? t("Creating account…") : t("Create account")}
              </button>
            </form>
          </>
        )}
        <p className="mt-3.5 text-center text-[13px] text-[var(--muted-foreground)]">
          {t("Already have an account?")}{" "}
          <Link href={loginHref} className="font-medium text-[var(--primary)] hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </div>

      <p className="mt-[18px] text-center text-[13px] text-[var(--muted-foreground)]">
        {t("DeepTutor · Agent-Native Learning")}
      </p>
    </div>
  );
}
