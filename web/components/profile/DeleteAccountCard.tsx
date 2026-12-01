"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { logout } from "@/lib/auth";
import { deleteOwnAccount } from "@/lib/profile-api";
import { browserPath } from "@/lib/workspace-scope";

/** Delete one's own account (polish batch §3), confirmed with the password. */
export function DeleteAccountCard() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section
      aria-labelledby="delete-account-heading"
      className="space-y-3 rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-6"
      data-testid="delete-account"
    >
      <h2 id="delete-account-heading" className="text-[16px] font-semibold text-[var(--foreground)]">
        {t("Delete account")}
      </h2>
      <p className="text-sm text-[var(--muted-foreground)]">
        {t("Your account and your learning records are deleted. Content you made goes to an administrator, and what you listed leaves the learning market. This cannot be undone.")}
      </p>
      {open ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            deleteOwnAccount(password)
              .then(async () => {
                await logout();
                window.location.replace(browserPath("/login"));
              })
              .catch((err) => {
                setError(err instanceof Error ? t(err.message) : String(err));
                setBusy(false);
              });
          }}
        >
          <input
            type="password"
            autoComplete="current-password"
            aria-label={t("Enter your password to confirm")}
            placeholder={t("Enter your password to confirm")}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--foreground)]"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || !password}
              className="flex items-center gap-1.5 rounded-full bg-[var(--destructive)] px-4 py-2 text-[13.5px] font-medium text-[var(--destructive-foreground)] disabled:opacity-50"
            >
              <Trash2 size={14} />
              {t("Delete my account")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setPassword("");
                setError("");
              }}
              className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-[13.5px]"
            >
              {t("Cancel")}
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-[var(--destructive)]">{error}</p>}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[var(--card)] px-4 py-2 text-[13.5px] font-medium text-[var(--destructive)] hover:bg-[var(--secondary)]"
        >
          <Trash2 size={14} />
          {t("Delete account")}
        </button>
      )}
    </section>
  );
}
