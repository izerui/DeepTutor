"use client";

import { ArrowDown, ArrowUp, Plus, Tags } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { inputClass } from "@/components/common/form-styles";
import { ListPage, type ListFilter } from "@/components/layout/ListPage";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import {
  addTaxonomyNode,
  deleteTaxonomyNode,
  getAdminTags,
  getAdminTaxonomy,
  mergeTags,
  moveTaxonomyNode,
  unmergeTag,
  updateTaxonomyNode,
  type AdminTags,
  type AdminTaxonomy,
  type AdminTaxonomyNode,
  type OtherNames,
} from "@/lib/catalog-api";
import { confirmAction } from "@/lib/confirm";
import { notify } from "@/lib/notifications";
import { Button } from "@/shared/ui/Button";
import type { Column } from "@/shared/ui/DataTable";
import { useAddressState } from "@/shared/ui/address-state";
import { DetailHead, DetailSection } from "@/shared/ui/ListDetail";
import { Panel } from "@/shared/ui/Panel";

import { AdminNav } from "./AdminNav";
import { catalogError, formatDay } from "./catalog-format";
import { MAX_TAG_LENGTH } from "./TagInput";
import { pickName, resetTaxonomyCache } from "./useTaxonomy";

const NAME_MAX = 40;

type Run = (work: () => Promise<AdminTaxonomy>) => Promise<boolean>;

/** The names besides Chinese and English, each in its own language. */
const OTHER_LANGUAGES = [
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "pl", label: "Polski" },
  { code: "uk", label: "Українська" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "tr", label: "Türkçe" },
  { code: "pt", label: "Português (Brasil)" },
  { code: "it", label: "Italiano" },
  { code: "hu", label: "Magyar" },
] as const;
type OtherCode = (typeof OTHER_LANGUAGES)[number]["code"];

const othersOf = (names: Partial<Record<OtherCode, string>>): Record<OtherCode, string> => ({
  de: names.de ?? "", fr: names.fr ?? "", pl: names.pl ?? "", uk: names.uk ?? "",
  ja: names.ja ?? "", ko: names.ko ?? "",
  vi: names.vi ?? "", tr: names.tr ?? "", pt: names.pt ?? "", it: names.it ?? "", hu: names.hu ?? "",
});
const trimmed = (others: Record<OtherCode, string>): OtherNames => ({
  de: others.de.trim(), fr: others.fr.trim(), pl: others.pl.trim(), uk: others.uk.trim(),
  ja: others.ja.trim(), ko: others.ko.trim(),
  vi: others.vi.trim(), tr: others.tr.trim(), pt: others.pt.trim(), it: others.it.trim(), hu: others.hu.trim(),
});
const sameOthers = (a: Record<OtherCode, string>, b: Record<OtherCode, string>) =>
  OTHER_LANGUAGES.every(({ code }) => a[code].trim() === b[code].trim());

/** The names of one entry: Chinese and English, the other interface languages behind a disclosure. */
function NameForm({
  names,
  submit,
  busy,
  onSubmit,
  onCancel,
  labelOf,
  label,
}: {
  names: AdminTaxonomyNode["names"] | null;
  submit: string;
  busy: boolean;
  onSubmit: (next: { zh: string; en: string; others: OtherNames; othersChanged: boolean }) => void;
  onCancel?: () => void;
  /** Names a field; without one the language itself does. */
  labelOf?: (language: string) => string;
  label: string;
}) {
  const { t } = useTranslation();
  const [zh, setZh] = useState(names?.zh ?? "");
  const [en, setEn] = useState(names?.en ?? "");
  const stored = othersOf(names ?? {});
  const [others, setOthers] = useState(stored);
  const [showOthers, setShowOthers] = useState(false);
  const othersChanged = !sameOthers(others, stored);
  const ready = names
    ? zh.trim() !== names.zh || en.trim() !== names.en || othersChanged
    : Boolean(zh.trim() || en.trim());
  const field = (code: string, language: string, value: string, change: (next: string) => void) => (
    <label key={code} className="grid gap-1 text-[12px] text-[var(--muted-foreground)]">
      {language}
      <input className={inputClass} lang={code} value={value} maxLength={NAME_MAX} aria-label={labelOf?.(language)} onChange={(event) => change(event.target.value)} />
    </label>
  );
  return (
    <form aria-label={label} className="grid gap-3" onSubmit={(event: FormEvent) => {
      event.preventDefault();
      if (ready && !busy) onSubmit({ zh: zh.trim(), en: en.trim(), others: trimmed(others), othersChanged });
    }}>
      {field("zh", t("Chinese name"), zh, setZh)}
      {field("en", t("English name"), en, setEn)}
      <button type="button" className="dt-link justify-self-start" aria-expanded={showOthers} onClick={() => setShowOthers(!showOthers)}>{t("Other languages")}</button>
      {showOthers ? (
        <div className="grid grid-cols-2 gap-3">
          {OTHER_LANGUAGES.map(({ code, label: language }) => field(code, language, others[code], (next) => setOthers({ ...others, [code]: next })))}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!ready || busy}>{submit}</Button>
        {onCancel ? <Button size="sm" variant="secondary" onClick={onCancel}>{t("Cancel")}</Button> : null}
      </div>
    </form>
  );
}

interface NodeRow {
  node: AdminTaxonomyNode;
  depth: 0 | 1 | 2;
  /** Its place among its siblings. */
  index: number;
  siblings: number;
  /** The names above it. */
  above: AdminTaxonomyNode[];
}

/** The tree read top to bottom, so it can be a table. */
function flatten(tree: AdminTaxonomy): NodeRow[] {
  return tree.stages.flatMap((stage, si) => [
    { node: stage, depth: 0 as const, index: si, siblings: tree.stages.length, above: [] },
    ...stage.subjects.flatMap((subject, ji) => [
      { node: subject, depth: 1 as const, index: ji, siblings: stage.subjects.length, above: [stage] },
      ...subject.children.map((child, ci) => ({ node: child, depth: 2 as const, index: ci, siblings: subject.children.length, above: [stage, subject] })),
    ]),
  ]);
}

const LEVEL = ["Stage", "Subject", "Sub-subject"] as const;

/** Platform batch 2 §8.1: rename, hide, reorder, add; delete only one's own unused entries. */
export function TaxonomyAdmin({ header }: { header?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const language = i18n?.language;
  const [tree, setTree] = useState<AdminTaxonomy | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    getAdminTaxonomy().then((next) => { setTree(next); setError(null); }, (reason) => setError(catalogError(reason, t)));
  }, [t]);
  useEffect(load, [load]);

  const run: Run = async (work) => {
    setBusy(true);
    setError(null);
    try {
      setTree(await work());
      // The market and the pickers read the classification again.
      resetTaxonomyCache();
      return true;
    } catch (reason) {
      setError(catalogError(reason, t));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const rows = useMemo(() => (tree ? flatten(tree) : []), [tree]);
  const name = useCallback((node: AdminTaxonomyNode) => pickName(node.names, language) || node.id, [language]);
  const columns = useMemo<Column<NodeRow>[]>(() => [
    {
      key: "name", header: t("Name"),
      cell: (row) => (
        <span className={`flex items-center gap-2 ${row.node.hidden ? "text-[var(--muted-foreground)]" : ""}`} style={{ paddingLeft: row.depth * 20 }}>
          <span className={row.depth === 0 ? "font-semibold" : row.depth === 1 ? "font-medium" : ""}>{name(row.node)}</span>
          {row.node.hidden ? <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px]">{t("Hidden")}</span> : null}
        </span>
      ),
    },
    { key: "level", header: t("Tier"), hideBelow: "lg", phone: "second", cell: (row) => <span className="text-[13px] text-[var(--muted-foreground)]">{t(LEVEL[row.depth])}</span> },
    { key: "origin", header: t("Origin"), hideBelow: "xl", cell: (row) => <span className="text-[13px] text-[var(--muted-foreground)]">{row.node.custom ? t("Added here") : t("Built in")}</span> },
    { key: "use", header: t("Content using it"), align: "right", phone: "end", sort: (row) => row.node.in_use, cell: (row) => row.node.in_use || "—" },
  ], [name, t]);
  const filters = useMemo<ListFilter<NodeRow>[]>(() => [
    {
      key: "stage", label: t("Stage"), any: t("All stages"),
      options: (tree?.stages ?? []).map((stage) => ({ value: stage.id, label: name(stage) })),
      test: (row, value) => row.node.id === value || row.above[0]?.id === value,
    },
    { key: "hidden", label: t("Shown"), any: t("Hidden or not"), options: [{ value: "1", label: t("Only hidden") }, { value: "0", label: t("Only shown") }], test: (row, value) => row.node.hidden === (value === "1") },
  ], [name, t, tree]);

  return (
    <ListPage
      header={header}
      title={t("Classification")}
      label={t("Classification")}
      storageKey="taxonomy"
      rowTestId="taxonomy-row"
      loading={tree === null && !error}
      error={error}
      onRetry={load}
      top={adding ? (
        <Panel title={t("Add stage")} className="mb-4">
          <div className="max-w-sm">
            <NameForm names={null} label={t("Add stage")} submit={t("Add")} busy={busy} onCancel={() => setAdding(false)}
              onSubmit={(next) => void run(() => addNode("", next)).then((ok) => ok && setAdding(false))} />
          </div>
        </Panel>
      ) : null}
      toolbar={<Button size="sm" variant="secondary" onClick={() => setAdding(true)}><Plus size={14} aria-hidden="true" />{t("Add stage")}</Button>}
      rows={rows}
      rowKey={(row) => row.node.id}
      columns={columns}
      filters={filters}
      search={{ placeholder: t("Search a name"), text: (row) => Object.values(row.node.names) }}
      note={t("Hidden entries are not offered in the market filters or when listing; content that uses them keeps them. Built-in entries can only be hidden.")}
      detail={(row) => <NodeDetail row={row} name={name} busy={busy} run={run} />}
      empty={{ icon: <Tags size={20} strokeWidth={1.8} aria-hidden="true" />, title: t("There is no classification yet"), action: <Button size="sm" onClick={() => setAdding(true)}>{t("Add stage")}</Button> }}
    />
  );
}

const addNode = (parent: string, next: { zh: string; en: string; others: OtherNames; othersChanged: boolean }) =>
  next.othersChanged ? addTaxonomyNode(parent, next.zh, next.en, next.others) : addTaxonomyNode(parent, next.zh, next.en);

function NodeDetail({ row, name, busy, run }: { row: NodeRow; name: (node: AdminTaxonomyNode) => string; busy: boolean; run: Run }) {
  const { t } = useTranslation();
  const { node } = row;
  const label = name(node);
  const [adding, setAdding] = useState(false);
  const childLabel = row.depth === 0 ? t("Add subject") : t("Add sub-subject");
  const hide = async (hidden: boolean) => {
    if (await run(() => updateTaxonomyNode(node.id, { hidden }))) {
      notify(hidden ? t("“{{name}}” is hidden", { name: label }) : t("“{{name}}” is shown again", { name: label }), {
        tone: "success", action: { label: t("Undo"), run: () => void run(() => updateTaxonomyNode(node.id, { hidden: !hidden })) },
      });
    }
  };
  return (
    <div data-testid={`node-${node.id}`}>
      <DetailHead title={label} meta={[...row.above.map(name), t(LEVEL[row.depth])].join(" · ")}>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void hide(!node.hidden)}>{node.hidden ? t("Show it") : t("Hide it")}</Button>
        <Button size="sm" variant="secondary" disabled={busy || row.index === 0} aria-label={t("Move {{name}} up", { name: label })} onClick={() => void run(() => moveTaxonomyNode(node.id, "up"))}><ArrowUp size={14} aria-hidden="true" /></Button>
        <Button size="sm" variant="secondary" disabled={busy || row.index === row.siblings - 1} aria-label={t("Move {{name}} down", { name: label })} onClick={() => void run(() => moveTaxonomyNode(node.id, "down"))}><ArrowDown size={14} aria-hidden="true" /></Button>
      </DetailHead>
      <DetailSection title={t("What it is called")} note={t("In use: {{count}}", { count: node.in_use })}>
        <NameForm key={JSON.stringify(node.names)} names={node.names} busy={busy} submit={t("Save")} label={t("Names of {{name}}", { name: label })}
          onSubmit={(next) => void run(() => updateTaxonomyNode(node.id, { name_zh: next.zh, name_en: next.en, ...(next.othersChanged ? { names: next.others } : {}) })).then((ok) => ok && notify(t("Saved"), { tone: "success" }))} />
      </DetailSection>
      {row.depth < 2 ? (
        <DetailSection title={childLabel}>
          {adding ? (
            <NameForm names={null} busy={busy} submit={t("Add")} label={childLabel} onCancel={() => setAdding(false)}
              onSubmit={(next) => void run(() => addNode(node.id, next)).then((ok) => ok && setAdding(false))} />
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}><Plus size={14} aria-hidden="true" />{childLabel}</Button>
          )}
        </DetailSection>
      ) : null}
      <DetailSection title={t("Delete")}>
        {node.custom ? (
          <Button size="sm" variant="danger" disabled={busy} aria-label={t("Delete {{name}}", { name: label })}
            onClick={() => void confirmAction(t("Delete “{{name}}”?", { name: label }), t("Delete")).then((yes): unknown => yes && run(() => deleteTaxonomyNode(node.id)))}>
            {t("Delete")}
          </Button>
        ) : (
          <p className="text-[13px] text-[var(--muted-foreground)]">{t("It is built in: it can be hidden, not deleted.")}</p>
        )}
      </DetailSection>
    </div>
  );
}

type TagRow = AdminTags["tags"][number];

/** Platform batch 2 §8.2: every tag in the market, merging one into another, and undoing a merge. */
export function TagAdmin({ header }: { header?: ReactNode }) {
  const { t } = useTranslation();
  const [data, setData] = useState<AdminTags | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getAdminTags().then((next) => { setData(next); setError(null); }, (reason) => setError(catalogError(reason, t)));
  }, [t]);
  useEffect(load, [load]);

  const run = async (work: () => Promise<AdminTags>) => {
    setBusy(true);
    setError(null);
    try {
      setData(await work());
      resetTaxonomyCache();
      return true;
    } catch (reason) {
      setError(catalogError(reason, t));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const undo = (from: string) => run(() => unmergeTag(from));
  const merge = async (from: string, to: string) => {
    if (!(await run(() => mergeTags(from, to)))) return;
    notify(t("#{{from}} is now #{{to}}", { from, to }), { tone: "success" });
  };

  const columns = useMemo<Column<TagRow>[]>(() => [
    { key: "tag", header: t("Tag"), sort: (row) => row.tag, cell: (row) => <span className="font-medium">#{row.tag}</span> },
    { key: "count", header: t("Content using it"), align: "right", phone: "end", sort: (row) => row.count, cell: (row) => row.count },
  ], [t]);

  return (
    <ListPage
      header={header}
      title={t("Tags")}
      label={t("Tags in use")}
      storageKey="tags"
      rowTestId="tag-row"
      loading={data === null && !error}
      error={error}
      onRetry={load}
      rows={data?.tags ?? []}
      rowKey={(row) => row.tag}
      columns={columns}
      search={{ placeholder: t("Search a tag"), text: (row) => [row.tag] }}
      detail={(row) => <TagDetail row={row} tags={data?.tags ?? []} busy={busy} onMerge={merge} />}
      below={data ? (
        <Panel title={t("Merges")} note={t("Undoing stops future replacement; tags already changed stay.")} className="mt-4">
          {data.merges.length === 0 ? (
            <p className="text-[13px] text-[var(--muted-foreground)]">{t("No tags were merged yet.")}</p>
          ) : (
            <ul className="-my-2 divide-y divide-[var(--border-soft)]">
              {data.merges.map((m) => (
                <li key={m.from} className="flex flex-wrap items-center gap-3 py-2 text-[13px]">
                  <span>#{m.from} → #{m.to}</span>
                  <span className="text-[12px] text-[var(--muted-foreground)]">{formatDay(m.at)}</span>
                  <button type="button" disabled={busy} className="dt-link ml-auto" aria-label={t("Undo merging {{tag}}", { tag: m.from })} onClick={() => void undo(m.from)}>{t("Undo")}</button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}
      empty={{ icon: <Tags size={20} strokeWidth={1.8} aria-hidden="true" />, title: t("Nothing has a tag yet"), description: t("Tags its author gives something appear here.") }}
    />
  );
}

function TagDetail({ row, tags, busy, onMerge }: { row: TagRow; tags: TagRow[]; busy: boolean; onMerge: (from: string, to: string) => Promise<void> }) {
  const { t } = useTranslation();
  const [to, setTo] = useState("");
  const target = to.trim();
  const ready = target && target.toLocaleLowerCase() !== row.tag.toLocaleLowerCase();
  return (
    <>
      <DetailHead title={`#${row.tag}`} meta={t("In use: {{count}}", { count: row.count })} />
      <DetailSection title={t("Merge it into another tag")}>
        <form aria-label={t("Merge tags")} className="grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          if (ready && !busy) void onMerge(row.tag, target);
        }}>
          <input className={inputClass} list="catalog-tag-options" value={to} maxLength={MAX_TAG_LENGTH} aria-label={t("Tag to keep")} placeholder={t("Tag to keep")} onChange={(event) => setTo(event.target.value)} />
          <datalist id="catalog-tag-options">
            {tags.filter((tag) => tag.tag !== row.tag).map((tag) => <option key={tag.tag} value={tag.tag} />)}
          </datalist>
          <p className="text-[12px] leading-relaxed text-[var(--muted-foreground)]">{t("Every listing's tag is replaced, and the tag is replaced whenever someone enters it later.")}</p>
          <Button type="submit" size="sm" className="justify-self-start" disabled={!ready || busy}>{t("Merge")}</Button>
        </form>
      </DetailSection>
    </>
  );
}

const VIEW_KEYS = ["tab", "q", "stage", "hidden"] as const;

/** ``/admin/catalog`` (platform batch 2 §8): administrators only. */
export default function CatalogAdmin() {
  const { t } = useTranslation();
  const [address, setAddress] = useAddressState(VIEW_KEYS);
  const tags = address.tab === "tags";
  const header = (
    <>
      <AdminNav />
      <SegmentedTabs
        className="mb-4"
        items={[{ key: "subjects", label: t("Stages and subjects") }, { key: "tags", label: t("Tags") }]}
        value={tags ? "tags" : "subjects"}
        onChange={(key) => setAddress({ tab: key === "tags" ? "tags" : "", q: "", stage: "", hidden: "" })}
      />
    </>
  );
  return tags ? <TagAdmin header={header} /> : <TaxonomyAdmin header={header} />;
}
