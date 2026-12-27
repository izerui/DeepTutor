"use client";

import { Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { inputClass } from "@/components/common/form-styles";
import { createUser, importUsers, resetUserPassword, type UserImportResult } from "@/lib/admin-api";
import { notify } from "@/lib/notifications";
import { errorText } from "@/lib/server-message";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Field } from "@/shared/ui/Field";

const PASSWORD_MIN = 8;

interface DialogState {
  open: boolean;
  onClose: () => void;
}

/** Administrators make learners' accounts only (spec 2026-11-05). */
export function CreateAccountDialog({ open, onClose, onCreated }: DialogState & { onCreated: () => void }) {
  return open ? <CreateForm onClose={onClose} onCreated={onCreated} /> : null;
}

function CreateForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { t } = useTranslation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = username.trim();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (busy || !name || password.length < PASSWORD_MIN) return;
    setBusy(true);
    setError("");
    try {
      await createUser(name, password);
      notify(t("Account {{username}} created", { username: name }), { tone: "success" });
      onCreated();
      onClose();
    } catch (reason) {
      setError(errorText(reason, t));
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} size="sm" busy={busy} title={t("Add user")} closeLabel={t("Close") as string}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>{t("Cancel")}</Button>
          <Button type="submit" form="create-account" loading={busy}>{t("Create the account")}</Button>
        </>
      }>
      <form id="create-account" onSubmit={(event) => void submit(event)} className="grid gap-3">
        <Field label={t("Username (or email)")} error={tried && !name ? t("Username is required.") : undefined}>
          <input data-autofocus type="text" autoComplete="off" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} />
        </Field>
        <Field label={t("Password (≥ 8 chars)")} error={tried && password.length < PASSWORD_MIN ? t("Password must be at least 8 characters.") : undefined}>
          <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
        </Field>
        {error ? <p role="alert" className="text-[12px] text-destructive">{error}</p> : null}
      </form>
    </Dialog>
  );
}

/** A forgotten password (spec 2026-10-29 D20): the administrator sets a new one and tells its owner. */
export function ResetPasswordDialog({ username, open, onClose }: DialogState & { username: string }) {
  return open ? <ResetForm username={username} onClose={onClose} /> : null;
}

function ResetForm({ username, onClose }: { username: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (busy || password.length < PASSWORD_MIN) return;
    setBusy(true);
    setError("");
    try {
      await resetUserPassword(username, password);
      notify(t("Password updated. Tell {{username}} their new password.", { username }), { tone: "success" });
      onClose();
    } catch (reason) {
      setError(errorText(reason, t));
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} size="sm" busy={busy} title={t("Reset password for {{username}}", { username })} closeLabel={t("Close") as string}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>{t("Cancel")}</Button>
          <Button type="submit" form="reset-password" loading={busy}>{t("Set the new password")}</Button>
        </>
      }>
      <form id="reset-password" onSubmit={(event) => void submit(event)} className="grid gap-3">
        <Field label={t("New password")} hint={t("Password must be at least 8 characters.")} error={tried && password.length < PASSWORD_MIN ? t("Password must be at least 8 characters.") : undefined}>
          <input data-autofocus type="text" autoComplete="off" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
        </Field>
        {error ? <p role="alert" className="text-[12px] text-destructive">{error}</p> : null}
      </form>
    </Dialog>
  );
}

/** Many learners at once from a CSV file; each row's outcome stays in view. */
export function ImportAccountsDialog({ open, onClose, onImported }: DialogState & { onImported: () => void }) {
  return open ? <ImportForm onClose={onClose} onImported={onImported} /> : null;
}

function ImportForm({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<UserImportResult | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !file) return;
    setBusy(true);
    setError("");
    try {
      setResult(await importUsers(file));
      onImported();
    } catch (reason) {
      setError(errorText(reason, t));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} size="md" busy={busy} title={t("Import users")} closeLabel={t("Close") as string}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>{result ? t("Close") : t("Cancel")}</Button>
          <Button type="submit" form="import-accounts" loading={busy} disabled={!file} icon={<Upload size={14} aria-hidden="true" />}>{t("Import")}</Button>
        </>
      }>
      <form id="import-accounts" onSubmit={(event) => void submit(event)} className="grid gap-3">
        <Field label={t("CSV file")} hint={t("Header: username,password,preset. Only ordinary user accounts can be imported.")}>
          <input data-autofocus type="file" accept=".csv,text/csv" disabled={busy} className={`${inputClass} py-1.5`}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
              setError("");
            }} />
        </Field>
        {error ? <p role="alert" className="text-[12px] text-destructive">{error}</p> : null}
        {result ? (
          <div role="status">
            <p className="text-[14px] font-medium">{t("{{created}} created, {{failed}} failed", { created: result.created_count, failed: result.failed_count })}</p>
            <ul className="mt-2 max-h-52 divide-y divide-[var(--border-soft)] overflow-y-auto text-[13px]">
              {result.results.map((row) => (
                <li key={`${row.row}-${row.username}`} className="flex items-start justify-between gap-3 py-1.5">
                  <span className="min-w-0 truncate"><span className="text-[var(--muted-foreground)]">{t("Row {{row}}", { row: row.row })}</span> · {row.username}</span>
                  <span className={row.ok ? "shrink-0 text-success-foreground" : "text-right text-destructive"}>{row.ok ? t("Created") : row.error}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </form>
    </Dialog>
  );
}
