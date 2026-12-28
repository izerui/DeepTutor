"use client";

import { pageActionClass, pageGridClass } from '@/components/layout/FeaturePage'
import { ItemMark } from '@/components/common/Marks'
import Tooltip from "@/shared/ui/Tooltip";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { confirmAction } from "@/lib/confirm"
import {
  Eye,
  Loader2,
  Lock,
  MessageSquarePlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import SpaceSectionHeader from "@/components/space/SpaceSectionHeader";
import { listCourses, type StudyCourse } from "@/lib/courses-api";
import { isValidSkillName, slugifySkillName } from "@/lib/skill-slug";
import {
  createPersona,
  deletePersona,
  getPersona,
  listPersonas,
  updatePersona,
  type PersonaInfo,
} from "@/lib/personas-api";
import { useOverlay } from "@/shared/ui/useOverlay";

interface PersonaEditorState {
  mode: "create" | "edit";
  originalName: string | null;
  name: string;
  description: string;
  content: string;
  saving: boolean;
  error: string | null;
}

interface PersonaViewerState {
  name: string;
  source?: string;
  readOnly: boolean;
  description: string;
  content: string;
  loading: boolean;
  error: string | null;
}

// Lazy-load the markdown renderer so the heavier markdown deps only ship
// when a user actually opens a persona viewer (matches SkillsSection).
const PersonaMarkdown = dynamic(
  () => import("@/components/common/SimpleMarkdownRenderer"),
  { ssr: false },
);

/**
 * Opens chat in create mode aimed at a persona (`/chat?create=persona`), the
 * same mode the composer's Create picker enters.
 */
export const DRAFT_PERSONA_IN_CHAT_HREF = "/chat?capability=&create=persona";

/**
 * Personas some subject uses as its default, keyed by persona name. There is
 * no account-wide default persona: a subject's default is what a new
 * conversation in that subject starts with, so that is what "in use" means.
 */
export function personaUsage(courses: StudyCourse[]): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const course of courses) {
    const persona = course.default_persona?.trim();
    if (!persona || course.status === "archived") continue;
    usage.set(persona, [...(usage.get(persona) ?? []), course.name]);
  }
  return usage;
}

/** Drop the YAML frontmatter block so the viewer shows just the playbook. */
function stripFrontmatter(md: string): string {
  const match = md.match(/^---\s*\n[\s\S]*?\n---\s*\n?/);
  return match ? md.slice(match[0].length) : md;
}

export default function PersonasSection() {
  const { t } = useTranslation();

  const [personas, setPersonas] = useState<PersonaInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editor, setEditor] = useState<PersonaEditorState | null>(null);
  const [viewer, setViewer] = useState<PersonaViewerState | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  useOverlay({ open: Boolean(viewer), onClose: () => setViewer(null) });
  const dismissEditor = useOverlay({ open: Boolean(editor), onClose: () => setEditor(null), box: editorRef, busy: editor?.saving });
  const [deleting, setDeleting] = useState<string | null>(null);
  const [courses, setCourses] = useState<StudyCourse[]>([]);
  const usage = useMemo(() => personaUsage(courses), [courses]);

  useEffect(() => {
    let cancelled = false;
    // Only feeds the "in use" mark; the page stands without it.
    listCourses()
      .then((next) => {
        if (!cancelled) setCourses(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await listPersonas({ force: true });
      setPersonas(items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // ── editor handlers ───────────────────────────────────────────────

  const openCreate = useCallback(() => {
    setEditor({
      mode: "create",
      originalName: null,
      name: "",
      description: "",
      content:
        "# My Persona\n\nDescribe the tone, attitude, and communication style the assistant should adopt.\n",
      saving: false,
      error: null,
    });
  }, []);

  const openEdit = useCallback(async (name: string) => {
    setEditor({
      mode: "edit",
      originalName: name,
      name,
      description: "",
      content: "",
      saving: true,
      error: null,
    });
    try {
      const detail = await getPersona(name);
      setEditor({
        mode: "edit",
        originalName: name,
        name: detail.name,
        description: detail.description,
        content: detail.content,
        saving: false,
        error: null,
      });
    } catch (err) {
      setEditor((prev) =>
        prev
          ? {
              ...prev,
              saving: false,
              error: err instanceof Error ? err.message : String(err),
            }
          : prev,
      );
    }
  }, []);

  const openView = useCallback(async (persona: PersonaInfo) => {
    setViewer({
      name: persona.name,
      source: persona.source,
      readOnly: Boolean(persona.read_only),
      description: persona.description,
      content: "",
      loading: true,
      error: null,
    });
    try {
      const detail = await getPersona(persona.name);
      setViewer({
        name: detail.name,
        source: detail.source ?? persona.source,
        readOnly: Boolean(detail.read_only),
        description: detail.description,
        content: detail.content,
        loading: false,
        error: null,
      });
    } catch (err) {
      setViewer((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              error: err instanceof Error ? err.message : String(err),
            }
          : prev,
      );
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!editor) return;
    const trimmedName = editor.name.trim();
    if (!trimmedName) {
      setEditor({ ...editor, error: t("Name is required") });
      return;
    }
    if (!isValidSkillName(trimmedName)) {
      setEditor({
        ...editor,
        error: t(
          "Name must use only lowercase letters, digits, and hyphens, and must start with a letter or digit.",
        ),
      });
      return;
    }
    setEditor({ ...editor, saving: true, error: null });
    try {
      if (editor.mode === "create") {
        await createPersona({
          name: trimmedName,
          description: editor.description,
          content: editor.content,
        });
      } else if (editor.originalName) {
        await updatePersona(editor.originalName, {
          description: editor.description,
          content: editor.content,
          rename_to:
            trimmedName !== editor.originalName ? trimmedName : undefined,
        });
      }
      setEditor(null);
      await load();
    } catch (err) {
      setEditor((prev) =>
        prev
          ? {
              ...prev,
              saving: false,
              error: err instanceof Error ? err.message : String(err),
            }
          : prev,
      );
    }
  }, [editor, load, t]);

  const handleDelete = useCallback(
    async (name: string) => {
      if (!(await confirmAction(t('Delete persona "{{name}}"?', { name }), t("Delete")))) return;
      setDeleting(name);
      try {
        await deletePersona(name);
        await load();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      } finally {
        setDeleting(null);
      }
    },
    [load, t],
  );

  // ── render ────────────────────────────────────────────────────────

  const editorNameInvalid = Boolean(
    editor?.name && !isValidSkillName(editor.name),
  );

  return (
    <div className="space-y-6">
      <SpaceSectionHeader
        title={t("Personas")}
        description={t(
          "Behavior presets that shape the assistant's tone and style. Apply one per chat turn from the composer.",
        )}
        meta={
          <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
            {personas.length} {t("personas.count.suffix")}
          </span>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={DRAFT_PERSONA_IN_CHAT_HREF}
              className={pageActionClass("secondary")}
            >
              <MessageSquarePlus size={14} strokeWidth={2} />
              {t("Draft in chat")}
            </Link>
            <button
              onClick={openCreate}
              className={pageActionClass()}
            >
              <Plus size={14} strokeWidth={2} />
              {t("New persona")}
            </button>
          </div>
        }
      />

      {errorMsg && (
        <div className="rounded-lg border border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--destructive)]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : personas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] text-[var(--muted-foreground)]">
            <Sparkles size={18} />
          </div>
          <p className="text-[14px] font-medium text-[var(--foreground)]">
            {t("No personas yet")}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] leading-relaxed text-[var(--muted-foreground)]">
            {t(
              "Create a persona to define a reusable behavior preset (e.g. a patient tutor, a blunt code reviewer).",
            )}
          </p>
          <button
            onClick={openCreate}
            className={`mt-4 ${pageActionClass()}`}
          >
            <Plus size={14} strokeWidth={2} />
            {t("Create your first persona")}
          </button>
        </div>
      ) : (
        <ul className={pageGridClass(3)}>
          {personas.map((persona) => {
            const readOnly = Boolean(persona.read_only);
            return (
              <Tooltip key={persona.name} label={t("View persona")} as="li" side="top">
                <div
                  className="group relative flex h-full cursor-pointer flex-col rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 transition-all hover:border-[var(--ring)] hover:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <ItemMark id={persona.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {/* The name opens the card and covers it; the card's other buttons lie above it. */}
                          <button
                            type="button"
                            aria-label={`${t("View persona")}: ${persona.name}`}
                            onClick={() => void openView(persona)}
                            className="truncate text-[15px] font-semibold text-[var(--foreground)] after:absolute after:inset-0 after:rounded-lg after:content-['']"
                          >
                            {persona.name}
                          </button>
                          {persona.source === "admin" ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                              {readOnly ? <Lock size={11} /> : null}
                              {t("Preset")}
                            </span>
                          ) : null}
                          {usage.has(persona.name) ? (
                            <span
                              title={t("Default persona of {{subjects}}", {
                                subjects: usage.get(persona.name)!.join(", "),
                              })}
                              className="inline-flex shrink-0 items-center rounded-full bg-[var(--success-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--success-foreground)]"
                            >
                              {t("In use")}
                            </span>
                          ) : null}
                        </div>
                        {usage.has(persona.name) ? (
                          <p className="mt-1 truncate text-[12px] text-[var(--muted-foreground)]">
                            {t("Default persona of {{subjects}}", {
                              subjects: usage.get(persona.name)!.join(", "),
                            })}
                          </p>
                        ) : null}
                        {persona.description ? (
                          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[color-mix(in_srgb,var(--foreground)_80%,transparent)]">
                            {persona.description}
                          </p>
                        ) : (
                          <p className="mt-1.5 text-[14px] text-[var(--muted-foreground)]">
                            {t("No description.")}
                          </p>
                        )}
                      </div>
                    </div>
                    {readOnly ? (
                      <span className="shrink-0 text-[var(--muted-foreground)] opacity-0 transition-opacity group-hover:opacity-100">
                        <Eye size={13} />
                      </span>
                    ) : (
                      <div className="relative z-[1] flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <Tooltip label={t("Edit")} side="top">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void openEdit(persona.name);
                            }}
                            className="rounded-xs p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                            aria-label={t("Edit")}
                          >
                            <Pencil size={13} />
                          </button>
                        </Tooltip>
                        <Tooltip label={t("Delete")} side="top">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDelete(persona.name);
                            }}
                            disabled={deleting === persona.name}
                            className="rounded-xs p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] hover:text-[var(--destructive)] disabled:opacity-50"
                            aria-label={t("Delete")}
                          >
                            {deleting === persona.name ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                </div>
              </Tooltip>
            );
          })}
        </ul>
      )}

      {/* Viewer modal — read-only content view, available for every persona */}
      {viewer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewer(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <UserRound
                  size={14}
                  className="shrink-0 text-[var(--muted-foreground)]"
                />
                <h3 className="truncate text-[14px] font-semibold text-[var(--foreground)]">
                  {viewer.name}
                </h3>
                {viewer.readOnly ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                    <Lock size={9} />
                    {t("Preset")}
                  </span>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {viewer.readOnly ? null : (
                  <button
                    onClick={() => {
                      const name = viewer.name;
                      setViewer(null);
                      void openEdit(name);
                    }}
                    className="inline-flex items-center gap-1 rounded-xs px-2 py-1 text-[12px] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"

                  >
                    <Pencil size={12} />
                    {t("Edit")}
                  </button>
                )}
                <button
                  aria-label={t("Close")}
                  onClick={() => setViewer(null)}
                  className="rounded-xs p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {viewer.description ? (
                <p className="mb-3 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
                  {viewer.description}
                </p>
              ) : null}
              {viewer.loading ? (
                <div className="flex items-center justify-center py-10 text-[var(--muted-foreground)]">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              ) : viewer.error ? (
                <div className="rounded-lg border border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--destructive)]">
                  {viewer.error}
                </div>
              ) : (
                <div className="prose-skill text-[14px] leading-relaxed text-[var(--foreground)]">
                  <PersonaMarkdown content={stripFrontmatter(viewer.content)} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Editor modal */}
      {editor && (
        <div
          ref={editorRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
              <div className="flex items-center gap-2">
                <UserRound
                  size={14}
                  className="text-[var(--muted-foreground)]"
                />
                <h3 className="text-[14px] font-semibold text-[var(--foreground)]">
                  {editor.mode === "create"
                    ? t("New persona")
                    : t("Edit persona")}
                </h3>
              </div>
              <button
                aria-label={t("Close")}
                onClick={dismissEditor}
                className="rounded-xs p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-foreground)]">
                  {t("Name")}
                </label>
                <input
                  value={editor.name}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      name: slugifySkillName(e.target.value),
                    })
                  }
                  placeholder={t("e.g. patient-tutor")}
                  className={`w-full rounded-sm border bg-[var(--background)] px-3 py-2 text-[13px] outline-none transition-colors focus:border-[color-mix(in_srgb,var(--foreground)_25%,transparent)] ${
                    editorNameInvalid
                      ? "border-[var(--destructive)]"
                      : "border-[var(--border)]"
                  }`}
                />
                <p
                  className={`mt-1 text-[12px] transition-colors ${
                    editorNameInvalid
                      ? "text-[var(--destructive)]"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  {t("Lowercase letters, digits, and hyphens only.")}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-foreground)]">
                  {t("Description")}
                </label>
                <input
                  value={editor.description}
                  onChange={(e) =>
                    setEditor({ ...editor, description: e.target.value })
                  }
                  placeholder={t("Short summary shown in the picker")}
                  className="w-full rounded-sm border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-[13px] outline-none transition-colors focus:border-[color-mix(in_srgb,var(--foreground)_25%,transparent)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-foreground)]">
                  {t("Markdown body")}
                </label>
                <textarea
                  aria-label={t("Markdown body")}
                  value={editor.content}
                  onChange={(e) =>
                    setEditor({ ...editor, content: e.target.value })
                  }
                  rows={14}
                  spellCheck={false}
                  className="w-full resize-y rounded-sm border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-[12px] leading-relaxed outline-none transition-colors focus:border-[color-mix(in_srgb,var(--foreground)_25%,transparent)]"
                />
                <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                  {t(
                    "YAML frontmatter is optional and is auto-managed for name and description.",
                  )}
                </p>
              </div>

              {editor.error && (
                <div className="rounded-lg border border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_5%,transparent)] px-3 py-2 text-[13px] text-[var(--destructive)]">
                  {editor.error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] px-5 py-3">
              <button
                onClick={() => setEditor(null)}
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-1.5 text-[13px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
              >
                {t("Cancel")}
              </button>
              <button
                onClick={() => void handleSave()}
                disabled={editor.saving}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--primary)] px-4 py-1.5 text-[13px] font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {editor.saving && (
                  <Loader2 size={12} className="animate-spin" />
                )}
                {t("Save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
