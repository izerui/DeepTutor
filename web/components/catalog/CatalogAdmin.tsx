"use client";

import { PAGE_TITLE_CLASS } from "@/components/layout/FeaturePage";
import { ArrowDown, ArrowLeft, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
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

import { AdminNav } from "./AdminNav";
import { catalogError, formatDay } from "./catalog-format";
import { MAX_TAG_LENGTH } from "./TagInput";
import { pickName, resetTaxonomyCache } from "./useTaxonomy";

const NAME_MAX = 40;
const small = "rounded-sm border border-[var(--border)] px-2 py-1 text-[12px] hover:bg-[var(--muted)] disabled:opacity-40";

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

/** "Other languages": one input per interface language besides Chinese and English. */
function OtherNameInputs({
  value,
  onChange,
  labelOf,
}: {
  value: Record<OtherCode, string>;
  onChange: (next: Record<OtherCode, string>) => void;
  labelOf: (language: string) => string;
}) {
  return (
    <div className="flex basis-full flex-wrap items-center gap-2">
      {OTHER_LANGUAGES.map(({ code, label }) => (
        <label key={code} className="inline-flex items-center gap-1 text-[12px] text-[var(--muted-foreground)]">
          {label}
          <input className={`${inputClass} w-36`} value={value[code]} maxLength={NAME_MAX} lang={code}
            aria-label={labelOf(label)} onChange={(e) => onChange({ ...value, [code]: e.target.value })} />
        </label>
      ))}
    </div>
  );
}

/** One entry: both names, hidden, its place among its siblings, and how many listings use it. */
function NodeRow({
  node,
  index,
  count,
  run,
  depth,
}: {
  node: AdminTaxonomyNode;
  index: number;
  count: number;
  run: Run;
  depth: 0 | 1 | 2;
}) {
  const { t, i18n } = useTranslation();
  const [zh, setZh] = useState(node.names.zh);
  const [en, setEn] = useState(node.names.en);
  const [others, setOthers] = useState(() => othersOf(node.names));
  const [showOthers, setShowOthers] = useState(false);
  const [seen, setSeen] = useState(node.names);
  if (seen !== node.names) {
    setSeen(node.names);
    setZh(node.names.zh);
    setEn(node.names.en);
    setOthers(othersOf(node.names));
  }
  const label = pickName(node.names, i18n?.language) || node.id;
  const othersChanged = !sameOthers(others, othersOf(node.names));
  const changed = zh.trim() !== node.names.zh || en.trim() !== node.names.en || othersChanged;
  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-sm border border-[var(--border)] px-2 py-1.5 text-[12.5px] ${node.hidden ? "opacity-60" : ""}`}
      style={{ marginLeft: depth * 20 }}
      data-testid={`node-${node.id}`}
    >
      <input className={`${inputClass} w-36`} value={zh} maxLength={NAME_MAX}
        aria-label={t("Chinese name of {{name}}", { name: label })} onChange={(e) => setZh(e.target.value)} />
      <input className={`${inputClass} w-40`} value={en} maxLength={NAME_MAX}
        aria-label={t("English name of {{name}}", { name: label })} onChange={(e) => setEn(e.target.value)} />
      <button type="button" className={small} disabled={!changed}
        onClick={() => void run(() => updateTaxonomyNode(node.id, {
          name_zh: zh.trim(), name_en: en.trim(), ...(othersChanged ? { names: trimmed(others) } : {}),
        }))}>
        {t("Save")}
      </button>
      <button type="button" className={small} aria-expanded={showOthers}
        aria-label={t("Other languages of {{name}}", { name: label })}
        onClick={() => setShowOthers(!showOthers)}>
        {t("Other languages")}
      </button>
      <label className="inline-flex items-center gap-1">
        <input type="checkbox" checked={node.hidden}
          aria-label={t("Hide {{name}}", { name: label })}
          onChange={(e) => void run(() => updateTaxonomyNode(node.id, { hidden: e.target.checked }))} />
        {t("Hidden")}
      </label>
      <button type="button" className={small} disabled={index === 0}
        aria-label={t("Move {{name}} up", { name: label })}
        onClick={() => void run(() => moveTaxonomyNode(node.id, "up"))}>
        <ArrowUp size={12} />
      </button>
      <button type="button" className={small} disabled={index === count - 1}
        aria-label={t("Move {{name}} down", { name: label })}
        onClick={() => void run(() => moveTaxonomyNode(node.id, "down"))}>
        <ArrowDown size={12} />
      </button>
      <span className="text-[12px] text-[var(--muted-foreground)]">{t("In use: {{count}}", { count: node.in_use })}</span>
      {node.custom ? (
        <button type="button" className={`${small} text-destructive`}
          aria-label={t("Delete {{name}}", { name: label })}
          onClick={() => {
            if (window.confirm(t("Delete “{{name}}”?", { name: label }))) void run(() => deleteTaxonomyNode(node.id));
          }}>
          {t("Delete")}
        </button>
      ) : (
        <span className="text-[12px] text-[var(--muted-foreground)]">{t("Built in")}</span>
      )}
      {showOthers && (
        <OtherNameInputs value={others} onChange={setOthers}
          labelOf={(language) => t("{{language}} name of {{name}}", { language, name: label })} />
      )}
    </div>
  );
}

/** "Add stage", "Add subject" or "Add sub-subject": a Chinese and an English name. */
function AddNode({ parent, label, run, depth }: { parent: string; label: string; run: Run; depth: 0 | 1 | 2 }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [zh, setZh] = useState("");
  const [en, setEn] = useState("");
  const [others, setOthers] = useState(() => othersOf({}));
  const [showOthers, setShowOthers] = useState(false);
  if (!open) {
    return (
      <button type="button" className="text-[12px] text-[var(--primary)] hover:underline" style={{ marginLeft: depth * 20 }}
        onClick={() => setOpen(true)}>
        + {label}
      </button>
    );
  }
  return (
    <form
      className="flex flex-wrap items-center gap-2 text-[12.5px]"
      style={{ marginLeft: depth * 20 }}
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        const names = trimmed(others);
        const anyOther = OTHER_LANGUAGES.some(({ code }) => names[code]);
        void run(() => (anyOther ? addTaxonomyNode(parent, zh.trim(), en.trim(), names) : addTaxonomyNode(parent, zh.trim(), en.trim()))).then((ok) => {
          if (!ok) return;
          setZh("");
          setEn("");
          setOthers(othersOf({}));
          setShowOthers(false);
          setOpen(false);
        });
      }}
    >
      <input className={`${inputClass} w-36`} value={zh} maxLength={NAME_MAX} placeholder={t("Chinese name")}
        aria-label={t("Chinese name")} onChange={(e) => setZh(e.target.value)} />
      <input className={`${inputClass} w-40`} value={en} maxLength={NAME_MAX} placeholder={t("English name")}
        aria-label={t("English name")} onChange={(e) => setEn(e.target.value)} />
      <button type="button" className={small} aria-expanded={showOthers} onClick={() => setShowOthers(!showOthers)}>
        {t("Other languages")}
      </button>
      <button type="submit" className={primaryClass} disabled={!zh.trim() && !en.trim()}>{t("Add")}</button>
      <button type="button" className={actionClass} onClick={() => setOpen(false)}>{t("Cancel")}</button>
      {showOthers && (
        <OtherNameInputs value={others} onChange={setOthers}
          labelOf={(language) => t("{{language}} name", { language })} />
      )}
    </form>
  );
}

/** Platform batch 2 §8.1: rename, hide, reorder, add; delete only one's own unused entries. */
export function TaxonomyAdmin() {
  const { t } = useTranslation();
  const [tree, setTree] = useState<AdminTaxonomy | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getAdminTaxonomy()
      .then((next) => alive && setTree(next))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [t]);

  const run: Run = async (work) => {
    setBusy(true);
    setError("");
    try {
      setTree(await work());
      // The market and the pickers read the classification again.
      resetTaxonomyCache();
      return true;
    } catch (err) {
      setError(catalogError(err, t));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="catalog-taxonomy" className="space-y-3">
      <div>
        <h2 id="catalog-taxonomy" className="text-[14px] font-semibold">{t("Classification")}</h2>
        <p className="text-[12px] text-[var(--muted-foreground)]">
          {t("Hidden entries are not offered in the market filters or when listing; content that uses them keeps them. Built-in entries can only be hidden.")}
        </p>
      </div>
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      {!tree ? (
        !error && <div aria-busy="true" className="h-40 animate-pulse rounded-lg bg-[var(--muted)]" />
      ) : (
        <fieldset disabled={busy} className="space-y-3">
          {tree.stages.map((stage, si) => (
            <div key={stage.id} className="space-y-1.5 rounded-lg border border-[var(--border)] p-2">
              <NodeRow node={stage} index={si} count={tree.stages.length} run={run} depth={0} />
              {stage.subjects.map((subject, ji) => (
                <div key={subject.id} className="space-y-1.5">
                  <NodeRow node={subject} index={ji} count={stage.subjects.length} run={run} depth={1} />
                  {subject.children.map((child, ci) => (
                    <NodeRow key={child.id} node={child} index={ci} count={subject.children.length} run={run} depth={2} />
                  ))}
                  <AddNode parent={subject.id} label={t("Add sub-subject")} run={run} depth={2} />
                </div>
              ))}
              <AddNode parent={stage.id} label={t("Add subject")} run={run} depth={1} />
            </div>
          ))}
          <AddNode parent="" label={t("Add stage")} run={run} depth={0} />
        </fieldset>
      )}
    </section>
  );
}

/** Platform batch 2 §8.2: every tag in the market, merging one into another, and undoing a merge. */
export function TagAdmin() {
  const { t } = useTranslation();
  const [data, setData] = useState<AdminTags | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getAdminTags()
      .then((next) => alive && setData(next))
      .catch((err) => alive && setError(catalogError(err, t)));
    return () => {
      alive = false;
    };
  }, [t]);

  const run = async (work: () => Promise<AdminTags>) => {
    setBusy(true);
    setError("");
    try {
      setData(await work());
      resetTaxonomyCache();
      return true;
    } catch (err) {
      setError(catalogError(err, t));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const ready = from.trim() && to.trim() && from.trim().toLocaleLowerCase() !== to.trim().toLocaleLowerCase();
  return (
    <section aria-labelledby="catalog-tags" className="space-y-3">
      <h2 id="catalog-tags" className="text-[14px] font-semibold">{t("Tags")}</h2>
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      {!data ? (
        !error && <div aria-busy="true" className="h-24 animate-pulse rounded-lg bg-[var(--muted)]" />
      ) : (
        <fieldset disabled={busy} className="space-y-4">
          {data.tags.length === 0 ? (
            <p className="text-[12.5px] text-[var(--muted-foreground)]">{t("No listing has tags yet.")}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5" aria-label={t("Tags in use")}>
              {data.tags.map((row) => (
                <li key={row.tag}>
                  <button type="button" className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)]"
                    onClick={() => (from ? setTo(row.tag) : setFrom(row.tag))}>
                    #{row.tag} <span className="text-[var(--muted-foreground)]">{row.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <datalist id="catalog-tag-options">
            {data.tags.map((row) => <option key={row.tag} value={row.tag} />)}
          </datalist>
          <form
            className="flex flex-wrap items-center gap-2 text-[12.5px]"
            aria-label={t("Merge tags")}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ready) return;
              void run(() => mergeTags(from.trim(), to.trim())).then((ok) => {
                if (!ok) return;
                setFrom("");
                setTo("");
              });
            }}
          >
            <span>{t("Merge")}</span>
            <input className={`${inputClass} w-40`} list="catalog-tag-options" value={from} maxLength={MAX_TAG_LENGTH}
              aria-label={t("Tag to merge")} onChange={(e) => setFrom(e.target.value)} />
            <span>{t("into")}</span>
            <input className={`${inputClass} w-40`} list="catalog-tag-options" value={to} maxLength={MAX_TAG_LENGTH}
              aria-label={t("Tag to keep")} onChange={(e) => setTo(e.target.value)} />
            <button type="submit" className={primaryClass} disabled={!ready}>{t("Merge")}</button>
          </form>
          <p className="text-[12px] text-[var(--muted-foreground)]">
            {t("Every listing's tag is replaced, and the tag is replaced whenever someone enters it later.")}
          </p>
          <div className="space-y-1.5">
            <h3 className="text-[13px] font-medium">{t("Merges")}</h3>
            {data.merges.length === 0 ? (
              <p className="text-[12.5px] text-[var(--muted-foreground)]">{t("No merges yet.")}</p>
            ) : (
              <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                {data.merges.map((m) => (
                  <li key={m.from} className="flex flex-wrap items-center gap-2 p-2 text-[12.5px]">
                    <span>#{m.from} → #{m.to}</span>
                    <span className="text-[12px] text-[var(--muted-foreground)]">{formatDay(m.at)}</span>
                    <button type="button" className={`${small} ml-auto`}
                      aria-label={t("Undo merging {{tag}}", { tag: m.from })}
                      onClick={() => void run(() => unmergeTag(m.from))}>
                      {t("Undo")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[12px] text-[var(--muted-foreground)]">
              {t("Undoing stops future replacement; tags already changed stay.")}
            </p>
          </div>
        </fieldset>
      )}
    </section>
  );
}

/** ``/admin/catalog`` (platform batch 2 §8): administrators only. */
export default function CatalogAdmin() {
  const { t } = useTranslation();
  return (
    <div className="h-full overflow-y-auto bg-[var(--background)] px-6 py-7 md:px-9 lg:py-9 [scrollbar-gutter:stable]">
      <div className="mx-auto max-w-[var(--page-over)] space-y-8">
        <div>
          <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-sm md:hidden text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            <ArrowLeft size={16} />
            {t("Back")}
          </Link>
          <AdminNav />
          <h1 className={PAGE_TITLE_CLASS}>{t("Classification and tags")}</h1>
        </div>
        <TaxonomyAdmin />
        <TagAdmin />
      </div>
    </div>
  );
}
