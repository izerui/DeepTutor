"use client";

/**
 * Partners — companions with their own soul, library and channels: the ones
 * the learner built, the ones shared with them, and the groups they form
 * (prototype partners.html). A row's detail says how it is set up; it can be
 * started, stopped and talked to from there.
 */

import { MessageCircle, Play, Plus, Square, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { UnderTabs } from "@/components/layout/AreaTabs";
import { PageHeader, pageActionClass } from "@/components/layout/FeaturePage";
import { ListPage } from "@/components/layout/ListPage";
import { useDiscussionModeLabel } from "@/components/partners/group/DiscussionModePicker";
import PartnerAvatar from "@/components/partners/PartnerAvatar";
import PartnerSetup, { enabledChannels } from "@/components/partners/PartnerSetup";
import { PartnerStatus } from "@/components/partners/partner-status";
import { confirmAction } from "@/lib/confirm";
import { notify } from "@/lib/notifications";
import { listPartnerGroups, type PartnerGroup } from "@/lib/partner-groups-api";
import { destroyPartner, listPartners, startPartner, stopPartner, type PartnerInfo } from "@/lib/partners-api";
import { formatRelativeTime } from "@/lib/relative-time";
import { errorText } from "@/lib/server-message";
import { navigateTask } from "@/lib/workspace-scope";
import { NameCell, type Column } from "@/shared/ui/DataTable";
import { useAddressState } from "@/shared/ui/address-state";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { MoreMenu } from "@/shared/ui/MoreMenu";

type Tab = "mine" | "shared" | "groups";
const KEYS = ["tab", "q"] as const;
const partnerHref = (id: string) => `/partners/${encodeURIComponent(id)}`;
const groupHref = (id: string) => `/partners/groups/${encodeURIComponent(id)}`;

export default function PartnersPage() {
  const { t } = useTranslation();
  const [address, setAddress] = useAddressState(KEYS);
  const tab: Tab = address.tab === "shared" || address.tab === "groups" ? address.tab : "mine";
  const [partners, setPartners] = useState<PartnerInfo[] | null>(null);
  const [groups, setGroups] = useState<PartnerGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    // One list holds the learner's own partners in full and shared ones as identity cards.
    listPartners().then((rows) => { setPartners(rows); setError(null); }, (reason) => setError(errorText(reason, t)));
    listPartnerGroups().then(setGroups, () => setGroups([]));
  }, [t]);
  useEffect(load, [load]);

  const mine = useMemo(() => partners?.filter((partner) => partner.can_manage !== false) ?? [], [partners]);
  const shared = useMemo(() => partners?.filter((partner) => partner.can_manage === false) ?? [], [partners]);
  // A group needs at least two members.
  const canFormGroup = (partners?.length ?? 0) >= 2;
  const newPartner = <Link href="/partners/new" className={pageActionClass("primary")}><Plus size={15} strokeWidth={2} aria-hidden="true" />{t("New partner")}</Link>;

  const go = (key: Tab) => () => setAddress({ tab: key === "mine" ? "" : key, q: "" });
  const header = (
    <>
      <PageHeader
        title={t("Partners")}
        meta={partners?.length ? (
          <span className="flex flex-wrap gap-x-4 text-[13px] text-[var(--muted-foreground)]">
            {([[t("Mine"), mine.length], [t("Running"), mine.filter((partner) => partner.running).length], [t("Groups"), groups?.length ?? 0]] as const).map(([label, value]) => (
              <span key={String(label)}>{label} <b className="font-semibold text-[var(--foreground)]">{value}</b></span>
            ))}
          </span>
        ) : null}
        action={
          <>
            {canFormGroup ? <Link href="/partners/groups/new" className={pageActionClass("secondary")}><Users size={15} aria-hidden="true" />{t("New group")}</Link> : null}
            {newPartner}
          </>
        }
      />
      <p className="-mt-2 mb-3 text-[14px] text-[var(--muted-foreground)]">{t("A companion teaches the way you ask: how it speaks, which model it uses, what it looks things up in. Choose who to talk with on the tutor page.")}</p>
      <UnderTabs
        label={t("Partners")}
        className="mb-4"
        items={[
          { key: "mine", label: t("My companions"), count: mine.length || null, active: tab === "mine", onSelect: go("mine") },
          { key: "shared", label: t("Shared with you"), count: shared.length || null, active: tab === "shared", onSelect: go("shared") },
          { key: "groups", label: t("Groups"), count: groups?.length || null, active: tab === "groups", onSelect: go("groups") },
        ]}
      />
    </>
  );

  if (tab === "groups") return <GroupList header={header} groups={groups} canForm={canFormGroup} />;
  return <PartnerList key={tab} header={header} shared={tab === "shared"} rows={partners ? (tab === "shared" ? shared : mine) : null} error={error} onChanged={load} newPartner={newPartner} />;
}

function PartnerList({ header, shared, rows, error, onChanged, newPartner }: {
  header: React.ReactNode; shared: boolean; rows: PartnerInfo[] | null; error: string | null; onChanged: () => void; newPartner: React.ReactNode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  const toggle = async (partner: PartnerInfo) => {
    setBusy(partner.partner_id);
    try {
      await (partner.running ? stopPartner : startPartner)(partner.partner_id);
      notify(partner.running ? t("{{name}} is stopped; earlier conversations are kept", { name: partner.name }) : t("{{name}} is running", { name: partner.name }), { tone: "success" });
      setFlash(partner.partner_id);
      onChanged();
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    } finally {
      setBusy("");
    }
  };
  const remove = async (partner: PartnerInfo) => {
    if (!(await confirmAction({
      title: t("Delete {{name}}?", { name: partner.name }),
      body: t("Its conversations, its own files and its channel connections go with it. This cannot be undone."),
      confirmLabel: t("Delete this partner"),
      requireText: partner.name,
    }))) return;
    try {
      await destroyPartner(partner.partner_id);
      notify(t("Deleted {{name}}", { name: partner.name }), { tone: "success" });
      onChanged();
    } catch (reason) {
      notify(errorText(reason, t), { tone: "error" });
    }
  };

  const columns = useMemo<Column<PartnerInfo>[]>(() => [
    {
      key: "name", header: t("Companion"), sort: (row) => row.name,
      cell: (row) => <NameCell icon={<PartnerAvatar name={row.name} emoji={row.emoji} color={row.color} image={row.avatar} size={32} />} title={row.name} detail={row.description} />,
    },
    { key: "model", header: t("Model"), hideBelow: "xl", sort: (row) => row.model ?? row.llm_selection?.model_id ?? "", cell: (row) => (shared ? "—" : row.model || row.llm_selection?.model_id || <span className="text-[var(--muted-foreground)]">{t("System default")}</span>) },
    { key: "where", header: t("Where to find it"), hideBelow: "lg", cell: (row) => [t("This site"), ...enabledChannels(row)].join(" · ") },
    { key: "state", header: t("Status"), align: "right", phone: "end", sort: (row) => (row.running ? 0 : 1), cell: (row) => <PartnerStatus running={row.running} /> },
  ], [shared, t]);

  return (
    <ListPage
      header={header}
      label={t("Partners")}
      storageKey={shared ? "partners-shared" : "partners"}
      rowTestId="partner-row"
      loading={rows === null && !error}
      error={error}
      onRetry={onChanged}
      rows={rows ?? []}
      rowKey={(row) => row.partner_id}
      columns={columns}
      search={{ placeholder: t("Search a companion"), text: (row) => [row.name, row.description] }}
      flashKey={flash}
      note={t("A stopped companion does not answer; earlier conversations are kept.")}
      onOpen={(row) => navigateTask(partnerHref(row.partner_id), router.push)}
      detail={(row) => (
        <>
          <DetailHead title={row.name} meta={row.description}>
            <Link href={partnerHref(row.partner_id)} className={pageActionClass("primary")}><MessageCircle size={14} aria-hidden="true" />{t("Talk with it")}</Link>
            {row.can_manage !== false ? (
              <button type="button" disabled={busy === row.partner_id} onClick={() => void toggle(row)} className={pageActionClass("secondary")}>
                {row.running ? <Square size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
                {row.running ? t("Stop") : t("Start")}
              </button>
            ) : null}
            <MoreMenu label={t("More")} items={[
              row.can_manage !== false && { key: "delete", label: t("Delete partner"), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: () => void remove(row) },
            ]} />
          </DetailHead>
          {row.start_error || row.last_reload_error ? (
            <DetailSection title={t("It could not start")}><p role="alert" className="text-[13px] text-destructive">{row.start_error || row.last_reload_error}</p></DetailSection>
          ) : null}
          <PartnerSetup partner={row} />
        </>
      )}
      empty={shared ? {
        icon: <Users size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t("Nobody has shared a companion with you yet"),
        description: t("One that is shared with you can be talked to; its setup stays its owner's."),
      } : {
        icon: <Users size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t("You have not made a companion yet"),
        description: t("Beside the tutor, you can make one that drills you, takes long sentences apart, or keeps you company."),
        action: newPartner,
      }}
    />
  );
}

function GroupList({ header, groups, canForm }: { header: React.ReactNode; groups: PartnerGroup[] | null; canForm: boolean }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const modeLabel = useDiscussionModeLabel();
  const faces = (group: PartnerGroup, size: number) => (
    <span className="flex -space-x-1.5">
      {group.members.slice(0, 5).map((member) => (
        <PartnerAvatar key={member.partner_id} name={member.name} emoji={member.emoji} color={member.color} image={member.avatar} size={size} className="ring-2 ring-[var(--card)]" />
      ))}
    </span>
  );
  return (
    <ListPage
      header={header}
      label={t("Groups")}
      storageKey="partner-groups"
      rowTestId="partner-group-row"
      loading={groups === null}
      rows={groups ?? []}
      rowKey={(row) => row.group_id}
      columns={[
        { key: "name", header: t("Group"), sort: (row) => row.name, cell: (row) => <NameCell title={row.name} detail={row.description} /> },
        { key: "members", header: t("Members"), phone: "end", sort: (row) => row.member_ids.length, cell: (row) => faces(row, 26) },
        { key: "mode", header: t("How they discuss"), hideBelow: "lg", phone: "second", cell: (row) => modeLabel(row.discussion_mode) },
        { key: "updated", header: t("Updated"), align: "right", hideBelow: "xl", className: "whitespace-nowrap text-[13px] text-[var(--muted-foreground)]", sort: (row) => row.updated_at ?? "", cell: (row) => (row.updated_at ? formatRelativeTime(Date.parse(row.updated_at) / 1000, i18n.language) : "—") },
      ]}
      note={t("Ask several Partners at once and compare how they differ.")}
      onOpen={(row) => navigateTask(groupHref(row.group_id), router.push)}
      detail={(row) => (
        <>
          <DetailHead title={row.name} meta={row.description}>
            <Link href={groupHref(row.group_id)} className={pageActionClass("primary")}><MessageCircle size={14} aria-hidden="true" />{t("Open the discussion")}</Link>
          </DetailHead>
          <DetailSection title={t("How they discuss")}><p className="text-[13px]">{modeLabel(row.discussion_mode)}</p></DetailSection>
          <DetailSection title={t("Members")} note={row.member_ids.length}>
            <ul className="space-y-2 text-[14px]">
              {row.members.map((member) => (
                <li key={member.partner_id} className="flex items-center gap-2.5"><PartnerAvatar name={member.name} emoji={member.emoji} color={member.color} image={member.avatar} size={26} />{member.name}</li>
              ))}
            </ul>
          </DetailSection>
        </>
      )}
      empty={{
        icon: <Users size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t("No groups yet"),
        description: canForm ? t("Bring two or more Partners together — they share the conversation but reason on their own.") : t("Create one more Partner to form your first group."),
        action: canForm ? <Link href="/partners/groups/new" className={pageActionClass("primary")}>{t("New group")}</Link> : undefined,
      }}
    />
  );
}
