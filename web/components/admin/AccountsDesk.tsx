"use client";

import { Gauge, KeyRound, RefreshCw, ShieldCheck, ShieldOff, SlidersHorizontal, Trash2, Upload, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AdminNav } from "@/components/catalog/AdminNav";
import { authorHref } from "@/components/catalog/catalog-format";
import { AiLimitPicker } from "@/components/home/AiUsage";
import { pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { UserAvatar } from "@/components/UserAvatar";
import { fetchUserGrant, saveUserGrant } from "@/features/multi-user/api";
import { BookPermissionEditor } from "@/features/multi-user/components/BookPermissionEditor";
import { GrantEditor } from "@/features/multi-user/components/GrantEditor";
import { LearnerProfileEditor } from "@/features/multi-user/components/LearnerProfileEditor";
import { MigrationResultsNotice } from "@/features/multi-user/components/MigrationResultsNotice";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { accountRoleLabelKey } from "@/lib/account-role";
import { deleteUser, listUsers, setUserRole, type UserRecord } from "@/lib/admin-api";
import { runBatch } from "@/lib/batch";
import { confirmAction } from "@/lib/confirm";
import { formatDate, type Language } from "@/lib/datetime";
import { notify } from "@/lib/notifications";
import { errorText } from "@/lib/server-message";
import { getAiOverview, type AiOverview } from "@/lib/workbench-api";
import { Button } from "@/shared/ui/Button";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { Dialog } from "@/shared/ui/Dialog";
import { IconButton } from "@/shared/ui/IconButton";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";

import { CreateAccountDialog, ImportAccountsDialog, ResetPasswordDialog } from "./AccountDialogs";
import { RegistrationToggle } from "./RegistrationToggle";

type Usage = AiOverview["accounts"][number];

/** ``created_at`` may be empty or unreadable in old records. */
function joined(iso: string, lang: Language): string {
  const at = iso ? new Date(iso) : null;
  return at && !Number.isNaN(at.getTime()) ? formatDate(at, lang) : "—";
}

/** How much of today's AI an account used; ``null`` where nothing limits it. */
const share = (usage: Usage | undefined) => (usage?.limit ? Math.min(1, usage.used / usage.limit) : null);

/** Administration › Accounts: everyone on the platform, and what the chosen one may use. */
export function AccountsDesk() {
  const { t, i18n } = useTranslation();
  const lang: Language = i18n.language?.startsWith("zh") ? "zh" : "en";
  const { userId: me } = useAuthStatus();
  const [users, setUsers] = useState<UserRecord[] | null>(null);
  const [usage, setUsage] = useState<ReadonlyMap<string, Usage>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"create" | "import" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [limiting, setLimiting] = useState<{ rows: UserRecord[]; clear: () => void } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [usageFailed, setUsageFailed] = useState(false);
  const loadUsage = useCallback(() => getAiOverview(1).then((next) => {
    setUsage(new Map(next.accounts.map((row) => [row.user_id, row])));
    setUsageFailed(false);
  }, () => setUsageFailed(true)), []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setUsers(await listUsers());
      setError(null);
    } catch (reason) {
      setError(errorText(reason, t));
    } finally {
      setRefreshing(false);
    }
    // The accounts are usable without the numbers beside them.
    void loadUsage();
  }, [loadUsage, t]);
  useEffect(() => {
    void load();
  }, [load, refresh]);

  const reload = () => setRefresh((value) => value + 1);

  const changeRole = async (user: UserRecord) => {
    const next = user.role === "admin" ? "learner" : "admin";
    if (next === "admin" && !(await confirmAction({
      title: t("Make {{username}} an administrator?", { username: user.username }),
      body: `${t("Admins can manage users and assignments. Each admin keeps their own learning data.")} ${t("What they made stays theirs.")}`,
      confirmLabel: t("Promote"),
      danger: false,
    }))) return;
    const write = async (role: UserRecord["role"]) => {
      await setUserRole(user.username, role);
      setUsers((rows) => rows?.map((row) => (row.id === user.id ? { ...row, role } : row)) ?? null);
      setFlash(user.id);
    };
    try {
      await write(next);
      notify(t("{{username}} is now: {{role}}", { username: user.username, role: t(accountRoleLabelKey(next)) }), {
        tone: "success",
        action: { label: t("Undo"), run: () => void write(user.role).catch((reason) => notify(errorText(reason, t), { tone: "error" })) },
      });
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    }
  };

  const remove = async (rows: UserRecord[], clear?: () => void) => {
    const one = rows.length === 1 ? rows[0] : null;
    if (!(await confirmAction({
      title: one ? t("Delete {{username}}?", { username: one.username }) : t("Delete {{count}} accounts?", { count: rows.length }),
      body: [t("This permanently removes the account and its assignments. This cannot be undone."), one ? "" : rows.map((row) => row.username).join(t("source list separator"))].filter(Boolean).join("\n\n"),
      confirmLabel: one ? t("Delete user") : t("Delete users"),
      requireText: one?.username,
    }))) return;
    try {
      const { done, complete } = await runBatch({
        title: t("Deleting {{count}} accounts", { count: rows.length }),
        items: rows.map((row) => ({ key: row.username, label: row.username })),
        work: deleteUser,
        said: (count) => (one ? t("Deleted {{username}}", { username: one.username }) : t("Deleted {{count}} accounts", { count })),
      });
      const gone = new Set(done);
      setUsers((all) => all?.filter((row) => !gone.has(row.username)) ?? null);
      if (complete) clear?.();
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    }
  };

  const columns = useMemo<Column<UserRecord>[]>(() => [
    {
      key: "name", header: t("Account"), sort: (row) => row.username,
      cell: (row) => (
        <NameCell
          icon={<UserAvatar username={row.username} userId={row.id} avatar={row.avatar} role={row.role} size={28} />}
          title={<>{row.username}{row.id === me ? <span className="ml-1.5 text-[12px] font-normal text-[var(--muted-foreground)]">{t("(you)")}</span> : null}</>}
        />
      ),
    },
    {
      key: "role", header: t("Role"), phone: "end", sort: (row) => row.role,
      cell: (row) => (
        <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${row.role === "admin" ? "bg-[var(--selected)] text-[var(--primary)]" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
          {t(accountRoleLabelKey(row.role))}
        </span>
      ),
    },
    {
      key: "ai", header: t("AI today"), hideBelow: "lg", sort: (row) => usage.get(row.id)?.used ?? null,
      cell: (row) => <AiToday usage={usage.get(row.id)} admin={row.role === "admin"} />,
    },
    {
      key: "joined", header: t("Joined"), align: "right", phone: "second", hideBelow: "xl", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]",
      sort: (row) => row.created_at, cell: (row) => joined(row.created_at, lang),
    },
  ], [lang, me, t, usage]);

  const filters = useMemo<ListFilter<UserRecord>[]>(() => [
    {
      key: "role", label: t("Role"), any: t("All roles"),
      options: (["admin", "learner"] as const).map((role) => ({ value: role, label: t(accountRoleLabelKey(role)) })),
      test: (row, value) => (row.role === "admin") === (value === "admin"),
    },
    {
      key: "ai", label: t("AI today"), any: t("Any AI use"),
      options: [
        { value: "used", label: t("Used some today") },
        { value: "low", label: t("Less than 20% left") },
        { value: "none", label: t("None used today") },
      ],
      test: (row, value) => {
        const mine = usage.get(row.id);
        if (value === "none") return !mine?.used;
        return value === "low" ? (share(mine) ?? 0) > 0.8 : Boolean(mine?.used);
      },
    },
  ], [t, usage]);

  return (
    <>
      <ListPage
        header={
          <AdminNav
            action={
              <>
                <RegistrationToggle />
                <IconButton label={t("Refresh")} size="sm" onClick={reload} disabled={refreshing} icon={<RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />} />
                <button type="button" onClick={() => setDialog("import")} className={pageActionClass("secondary")}><Upload size={14} aria-hidden="true" />{t("Import users")}</button>
                <button type="button" onClick={() => setDialog("create")} className={pageActionClass("primary")}><UserPlus size={14} aria-hidden="true" />{t("Add user")}</button>
              </>
            }
          />
        }
        top={
          <>
            <MigrationResultsNotice />
            {usageFailed ? (
              <p role="status" className="mb-3 text-[13px] text-[var(--muted-foreground)]">
                {t("Today's AI use could not be refreshed; the numbers may be old.")}{" "}
                <button type="button" className="dt-link" onClick={() => void loadUsage()}>{t("Try again")}</button>
              </p>
            ) : null}
          </>
        }
        label={t("User Management")}
        storageKey="accounts"
        rowTestId="account-row"
        loading={users === null && !error}
        error={error}
        onRetry={reload}
        rows={users ?? []}
        rowKey={(row) => row.id}
        columns={columns}
        filters={filters}
        search={{ placeholder: t("Search users…"), text: (row) => [row.username] }}
        flashKey={flash}
        note={t("There are only two kinds of account: administrators and learners.")}
        bulk={{
          disabled: (row) => row.id === me,
          actions: (rows, clear) => (
            <>
              <Button size="sm" variant="secondary" onClick={() => setLimiting({ rows, clear })}><Gauge size={14} aria-hidden="true" />{t("Set the daily AI limit")}</Button>
              <Button size="sm" variant="danger" onClick={() => void remove(rows, clear)}><Trash2 size={14} aria-hidden="true" />{t("Delete selected")}</Button>
            </>
          ),
        }}
        detail={(row) => (
          <AccountDetail user={row} self={row.id === me} usage={usage.get(row.id)} joined={joined(row.created_at, lang)}
            onRole={() => void changeRole(row)} onDelete={() => void remove([row])} onLimit={reload} />
        )}
        below={
          <p className="mt-4 text-[13px] text-[var(--muted-foreground)]" data-testid="admin-hand-over-hint">
            {t("Courses and lessons you hold can be handed to a learner.")}{" "}
            <Link href="/mine" className="dt-link">{t("What I made")}</Link>
          </p>
        }
        empty={{
          icon: <Users size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: t("No users yet"),
          description: t("Accounts you create will appear here."),
          action: <button type="button" onClick={() => setDialog("create")} className={pageActionClass("primary")}>{t("Add user")}</button>,
        }}
      />
      <CreateAccountDialog open={dialog === "create"} onClose={() => setDialog(null)} onCreated={reload} />
      <ImportAccountsDialog open={dialog === "import"} onClose={() => setDialog(null)} onImported={reload} />
      {limiting ? (
        <LimitDialog rows={limiting.rows} onClose={() => setLimiting(null)} onDone={(complete) => {
          if (complete) limiting.clear();
          setLimiting(null);
          reload();
        }} />
      ) : null}
    </>
  );
}

function AiToday({ usage, admin }: { usage?: Usage; admin: boolean }) {
  const { t } = useTranslation();
  const part = share(usage);
  if (!usage?.used && part === null) return <span className="text-[13px] text-[var(--muted-foreground)]">{admin ? t("Not limited") : "—"}</span>;
  if (part === null) return <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{t("{{count}} tokens", { count: usage?.used ?? 0 })}</span>;
  const percent = Math.round(part * 100);
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-[var(--muted)]">
        <span className={`dt-grow-x block h-full rounded-full ${percent >= 80 ? "bg-destructive" : "bg-[var(--brand)]"}`} style={{ width: `${percent}%` }} />
      </span>
      <span className="whitespace-nowrap text-[13px] text-[var(--muted-foreground)]">{percent}%</span>
    </span>
  );
}

function AccountDetail({ user, self, usage, joined: since, onRole, onDelete, onLimit }: {
  user: UserRecord; self: boolean; usage?: Usage; joined: string; onRole: () => void; onDelete: () => void; onLimit: () => void;
}) {
  const { t } = useTranslation();
  const [resetting, setResetting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const admin = user.role === "admin";
  return (
    <div data-testid="account-detail">
      <DetailHead title={user.username} meta={t("{{role}} · joined {{date}}", { role: t(accountRoleLabelKey(user.role)), date: since })}>
        <Button size="sm" variant="secondary" onClick={() => setResetting(true)}><KeyRound size={14} aria-hidden="true" />{t("Reset password")}</Button>
        <Button size="sm" variant="secondary" disabled={self} title={self ? t("Cannot change your own role") : undefined} onClick={onRole}>
          {admin ? <ShieldOff size={14} aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />}
          {admin ? t("Make a learner") : t("Promote to admin")}
        </Button>
        <MoreMenu label={t("More")} items={[
          { key: "delete", label: t("Delete user"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, disabled: self, onSelect: onDelete },
        ]} />
      </DetailHead>
      {admin ? (
        <DetailSection title={t("What an administrator can do")}>
          <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">
            {t("Reviews listings, manages accounts, classification and AI. An administrator is not limited in AI, and cannot see a learner's own study, chats or notes.")}
          </p>
        </DetailSection>
      ) : (
        <>
          <DailyLimit userId={user.id} usage={usage} onSaved={onLimit} />
          <DetailSection title={t("Models and tools")}>
            <p className="mb-3 text-[13px] leading-relaxed text-[var(--muted-foreground)]">{t("Which models, skills and tools of the platform this learner may use.")}</p>
            <Button size="sm" variant="secondary" onClick={() => setAssigning(true)}><SlidersHorizontal size={14} aria-hidden="true" />{t("Manage assignments")}</Button>
          </DetailSection>
          <div className="dt-plain-panel border-b border-[var(--border-soft)] px-5 py-4"><BookPermissionEditor userId={user.id} /></div>
          <div className="dt-plain-panel border-b border-[var(--border-soft)]"><LearnerProfileEditor username={user.username} /></div>
        </>
      )}
      <DetailSection title={t("What they made")}>
        <Link href={authorHref(user.id)} className="dt-link">{t("See what they have in the market")}</Link>
      </DetailSection>
      <ResetPasswordDialog username={user.username} open={resetting} onClose={() => setResetting(false)} />
      <Dialog open={assigning} onClose={() => setAssigning(false)} keeps placement="right" className="max-w-[720px]" bodyClassName="flex min-h-0 flex-1 flex-col"
        title={t("Assign access to {{username}}", { username: user.username })} closeLabel={t("Close") as string}>
        <GrantEditor userId={user.id} />
      </Dialog>
    </div>
  );
}

/** One learner's daily AI: how much of it went today, and their own limit; a change is saved at once. */
function DailyLimit({ userId, usage, onSaved }: { userId: string; usage?: Usage; onSaved: () => void }) {
  const { t } = useTranslation();
  const [limit, setLimit] = useState<number | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    fetchUserGrant(userId).then(
      (grant) => alive && setLimit(grant.ai_daily_tokens ?? null),
      (reason) => alive && setError(errorText(reason, t)),
    );
    return () => {
      alive = false;
    };
  }, [t, userId]);
  const save = async (next: number | null, undoTo?: number | null) => {
    setError("");
    try {
      await setDailyLimit(userId, next);
      setLimit(next);
      onSaved();
      notify(t("Daily AI limit changed"), {
        tone: "success",
        action: undoTo === undefined ? undefined : { label: t("Undo"), run: () => void save(undoTo) },
      });
    } catch (reason) {
      setError(errorText(reason, t));
    }
  };
  const part = share(usage);
  return (
    <DetailSection title={t("AI today")} note={part === null ? undefined : t("{{percent}}% used", { percent: Math.round(part * 100) })}>
      {part !== null ? (
        <span aria-hidden="true" className="mb-3 block h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
          <span className={`dt-grow-x block h-full rounded-full ${part >= 0.8 ? "bg-destructive" : "bg-[var(--brand)]"}`} style={{ width: `${part * 100}%` }} />
        </span>
      ) : null}
      {limit === undefined ? (error ? null : <span className="dt-sk h-8 w-40" />) : (
        <AiLimitPicker value={limit ?? undefined} inheritLabel={t("Same as everyone")} onChange={(value) => void save(value ?? null, limit)} />
      )}
      <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">{t("Once it is used up, requests that need a model stop until the next day.")}</p>
      {error ? <p role="alert" className="mt-2 text-[12px] text-destructive">{error}</p> : null}
    </DetailSection>
  );
}

async function setDailyLimit(userId: string, tokens: number | null): Promise<void> {
  // Written over what is stored now, so other settings of the account stay.
  const grant = await fetchUserGrant(userId);
  await saveUserGrant(userId, { ...grant, ai_daily_tokens: tokens });
}

function LimitDialog({ rows, onClose, onDone }: { rows: UserRecord[]; onClose: () => void; onDone: (complete: boolean) => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState<number | undefined>(undefined);
  const learners = rows.filter((row) => row.role !== "admin");
  const apply = async () => {
    onClose();
    try {
      const { complete } = await runBatch({
        title: t("Setting the daily AI limit of {{count}} accounts", { count: learners.length }),
        items: learners.map((row) => ({ key: row.id, label: row.username })),
        work: (id) => setDailyLimit(id, value ?? null),
        said: (count) => t("Daily AI limit changed for {{count}} learners", { count }),
      });
      onDone(complete);
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    }
  };
  return (
    <Dialog open onClose={onClose} size="sm" title={t("Set the daily AI limit")} closeLabel={t("Close") as string}
      description={learners.length < rows.length ? t("Administrators are not limited; {{count}} learners change.", { count: learners.length }) : t("{{count}} learners change.", { count: learners.length })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t("Cancel")}</Button>
          <Button disabled={!learners.length} onClick={() => void apply()}>{t("Set the limit")}</Button>
        </>
      }>
      <AiLimitPicker value={value} inheritLabel={t("Same as everyone")} onChange={setValue} />
    </Dialog>
  );
}
