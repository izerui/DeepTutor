"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { confirmAction } from "@/lib/confirm";
import { Archive, BookOpen, Plus, Save, Send, Sparkles, Trash2, X } from "lucide-react";

import { actionClass, inputClass, primaryClass } from "@/components/common/form-styles";
import QuestionBankPicker from "@/components/chat/QuestionBankPicker";
import { ListingPanel } from "@/components/catalog/ListingPanel";
import { listKnowledgeBases } from "@/features/knowledge/api/catalog";
import {
  archiveSet,
  deleteSet,
  generateQuestions,
  getSet,
  publishSet,
  questionsFromBank,
  updateSet,
  type PracticeQuestion,
  type PracticeQuestionType,
  type PracticeSetDraft,
  type ScoreMode,
} from "@/lib/practice-sets-api";
import { addCoursePracticeSet, getCourse } from "@/lib/tasks-api";
import { BookSource } from "./SetReview";
import { SetResults } from "./SetResults";

const sectionClass = "space-y-3 rounded-lg border border-[var(--border)] p-4";
const titleClass = "text-[14px] font-medium text-[var(--foreground)]";
const hintClass = "text-[12px] leading-relaxed text-[var(--muted-foreground)]";

const TYPE_LABELS: Record<PracticeQuestionType, string> = {
  choice: "Single choice",
  multi_choice: "Multiple choice",
  concept: "True or false",
  fill_in_blank: "Fill in the blank",
  short_answer: "Short answer",
  written: "Written answer",
  coding: "Coding",
};

const blankQuestion = (kind: PracticeQuestionType = "choice"): PracticeQuestion => ({
  question_id: "",
  question: "",
  question_type: kind,
  options: kind === "choice" || kind === "multi_choice" ? { A: "", B: "", C: "", D: "" } : {},
  correct_answer: "",
  explanation: "",
  points: 1,
});

/** Prototype practice-sets.html: one button per common kind; each question's own type menu offers the rest. */
const ADD_KINDS: [PracticeQuestionType, string][] = [
  ["choice", "Add single choice"],
  ["fill_in_blank", "Add fill in the blank"],
  ["written", "Add written answer"],
];

/** An author's practice set: draft, publish and report (spec 2026-10-29 §8). */
export function SetEditor({
  setId,
  onChanged,
  onDeleted,
  courseId,
}: {
  setId: string;
  onChanged: () => void;
  onDeleted: () => void;
  /** Follow-ups §3: opened from this course's report; once published it can be added to the course. */
  courseId?: string | null;
}) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<PracticeSetDraft | null>(null);
  const [draft, setDraft] = useState<PracticeSetDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let alive = true;
    getSet(setId)
      .then((next) => {
        if (!alive) return;
        setSaved(next);
        setDraft(next);
      })
      .catch((err) => alive && setError(err instanceof Error ? t(err.message) : String(err)));
    return () => {
      alive = false;
    };
  }, [setId, t]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useLeaveGuard(dirty);

  if (!draft || !saved) {
    return error ? (
      <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>
    ) : (
      <div aria-busy="true" className="h-60 animate-pulse rounded-lg bg-[var(--muted)]" />
    );
  }

  const run = async (action: () => Promise<PracticeSetDraft | void>, message = "") => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await action();
      if (next) {
        setSaved(next);
        setDraft(next);
      }
      onChanged();
      setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : String(err));
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    updateSet(setId, {
      title: draft.title,
      description: draft.description,
      questions: draft.questions,
      attempts_limit: draft.attempts_limit ?? null,
      score_mode: draft.score_mode ?? "best",
    });
  const patch = (update: Partial<PracticeSetDraft>) => setDraft({ ...draft, ...update });
  const setQuestion = (index: number, question: PracticeQuestion) =>
    patch({ questions: draft.questions.map((q, i) => (i === index ? question : q)) });
  const addQuestions = (questions: PracticeQuestion[]) => patch({ questions: [...draft.questions, ...questions] });

  const published = saved.current_revision > 0;
  return (
    // Prototype practice-sets.html 我出的练习 · 编辑: the title, its state and the
    // save / publish actions on top; the questions on the left; the answering
    // rules, what happens after submitting and who can take it on the right.
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className={`${inputClass} h-12 min-w-0 basis-full border-transparent bg-transparent text-[24px] font-semibold sm:flex-1 sm:basis-0`}
          value={draft.title}
          maxLength={200}
          aria-label={t("Title")}
          onChange={(e) => patch({ title: e.target.value })}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={actionClass} disabled={!dirty} onClick={() => void run(save, t("Saved."))}>
            <Save size={13} />
            {t("Save draft")}
          </button>
          <button
            type="button"
            className={primaryClass}
            disabled={
              draft.questions.length === 0 || draft.status === "archived"
            }
            onClick={() =>
              void run(async () => {
                await save();
                // Platform batch 1 §4.4: a first publication goes to nobody until people join from the market.
                return publishSet(setId);
              }, t("Published."))
            }
          >
            <Send size={13} />
            {published ? t("Publish new version") : t("Publish")}
          </button>
        </div>
      </div>
      <p className={hintClass}>
        {published
          ? t("Published v{{revision}}. Changes reach learners only after you publish a new version; earlier submissions keep their version.", { revision: saved.current_revision })
          : t("Draft. Learners see nothing until you publish.")}
      </p>
      {error && <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>}
      {notice && <p role="status" className="text-[12px] text-[var(--muted-foreground)]">{notice}</p>}
      {courseId && saved.status === "published" && published && (
        <AddToCourse courseId={courseId} setId={setId} />
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <section className={sectionClass}>
            <textarea
              className="w-full rounded-sm border border-[var(--border)] bg-[var(--background)] p-3 text-[13px]"
              rows={2}
              maxLength={4000}
              aria-label={t("Instructions for learners (optional)")}
              placeholder={t("Instructions for learners (optional)")}
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </section>

          <section className={sectionClass}>
            <h3 className={titleClass}>
              {t("Questions")} <span className="text-[var(--muted-foreground)]">({draft.questions.length})</span>
            </h3>
            <ol className="space-y-3">
              {draft.questions.map((question, index) => (
                <QuestionEditor
                  key={`${question.question_id}-${index}`}
                  index={index}
                  question={question}
                  onChange={(next) => setQuestion(index, next)}
                  onRemove={() => patch({ questions: draft.questions.filter((_, i) => i !== index) })}
                />
              ))}
            </ol>
            <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
              {ADD_KINDS.map(([kind, label]) => (
                <button key={kind} type="button" className={actionClass} onClick={() => addQuestions([blankQuestion(kind)])}>
                  <Plus size={13} />
                  {t(label)}
                </button>
              ))}
              <button type="button" className={actionClass} onClick={() => setPicking(true)}>
                <BookOpen size={13} />
                {t("Pick from my question bank")}
              </button>
            </div>
            <GeneratePanel onGenerated={addQuestions} onError={setError} />
          </section>

          {published && <SetResults setId={setId} />}
        </div>

        <aside aria-label={t("Answering rules")} className="min-w-0 space-y-4">
          <section className={sectionClass}>
            <h3 className={`${titleClass} flex items-center gap-2`}>
              {t("Answering rules")}
              <span className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${saved.status === "published"
                ? "bg-success-surface text-success-foreground" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                {t(saved.status === "published" ? "Published" : saved.status === "archived" ? "Archived" : "Draft")}
              </span>
            </h3>
            <label className="block space-y-1 text-[13px]">
              <span className="block text-[var(--muted-foreground)]">{t("Attempts allowed")}</span>
              <input
                type="number"
                min={1}
                max={100}
                placeholder={t("No limit")}
                className="h-9 w-28 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
                value={draft.attempts_limit ?? ""}
                onChange={(e) => patch({ attempts_limit: e.target.value ? Math.max(1, Math.min(100, Number(e.target.value))) : null })}
              />
            </label>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-[13px] text-[var(--muted-foreground)]">{t("Score counts")}</legend>
              {([
                ["best", "The best attempt", "Encourages practice; suits everyday revision."],
                ["first", "Only the first attempt", "Shows the real level; suits a mock exam."],
              ] as [ScoreMode, string, string][]).map(([mode, label, reason]) => {
                const chosen = (draft.score_mode ?? "best") === mode;
                return (
                  <label key={mode} className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] transition-colors ${chosen
                    ? "border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_6%,var(--card))]" : "border-[var(--border)] hover:border-[var(--border-hover)]"}`}>
                    <input type="radio" name={`score-mode-${setId}`} className="mt-0.5 accent-[var(--primary)]" checked={chosen}
                      onChange={() => patch({ score_mode: mode })} />
                    <span>
                      <span className="block font-semibold text-[var(--foreground)]">{t(label)}</span>
                      <span className="block text-[12px] text-[var(--muted-foreground)]">{t(reason)}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
          </section>

          <section className={sectionClass}>
            <h3 className={titleClass}>{t("After submitting")}</h3>
            <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">
              {t("Learners see each answer marked with its explanation; their wrong answers go to their own mistakes. Written answers are graded by AI against your reference answer.")}
            </p>
          </section>

          <section className={sectionClass}>
            <h3 className={titleClass}>{t("Who can take it")}</h3>
            {published ? (
              <ListingPanel kind="practice_set" itemId={setId} onChanged={onChanged} />
            ) : (
              <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">
                {t("After publishing, put it in a course as a lesson or list it in the learning market.")}
              </p>
            )}
          </section>

          <div className="flex flex-wrap gap-2">
            {saved.current_revision === 0 ? (
              <button
                type="button"
                className={actionClass}
                onClick={() => {
                  void confirmAction(t("Delete this practice set?"), t("Delete")).then((yes): unknown => yes && run(() => deleteSet(setId).then(onDeleted)));
                }}
              >
                <Trash2 size={13} />
                {t("Delete")}
              </button>
            ) : (
              saved.status !== "archived" && (
                <button
                  type="button"
                  className={actionClass}
                  onClick={() => {
                    void confirmAction(t("Archive this practice set? Learners can no longer answer it; results are kept."), t("Archive")).then((yes): unknown => yes && run(() => archiveSet(setId)));
                  }}
                >
                  <Archive size={13} />
                  {t("Archive")}
                </button>
              )
            )}
          </div>
        </aside>
      </div>

      <QuestionBankPicker
        open={picking}
        initialSelected={[]}
        onClose={() => setPicking(false)}
        onApply={(entries) => {
          setPicking(false);
          if (entries.length === 0) return;
          void questionsFromBank(entries.map((entry) => entry.id))
            .then(addQuestions)
            .catch((err) => setError(err instanceof Error ? t(err.message) : String(err)));
        }}
      />
    </fieldset>
  );
}

function QuestionEditor({
  index,
  question,
  onChange,
  onRemove,
}: {
  index: number;
  question: PracticeQuestion;
  onChange: (question: PracticeQuestion) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const set = (update: Partial<PracticeQuestion>) => onChange({ ...question, ...update });
  const hasOptions = question.question_type === "choice" || question.question_type === "multi_choice";
  return (
    <li className="space-y-2 rounded-sm border border-[var(--border)] p-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{index + 1}.</span>
        <select
          aria-label={t("Question type")}
          className="h-8 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
          value={question.question_type}
          onChange={(e) => {
            const kind = e.target.value as PracticeQuestionType;
            const choice = kind === "choice" || kind === "multi_choice";
            set({
              question_type: kind,
              options: choice ? (Object.keys(question.options).length ? question.options : blankQuestion().options) : {},
            });
          }}
        >
          {(Object.keys(TYPE_LABELS) as PracticeQuestionType[]).map((kind) => (
            <option key={kind} value={kind}>{t(TYPE_LABELS[kind])}</option>
          ))}
        </select>
        <label className="flex items-center gap-1">
          {t("Points")}
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            className="h-8 w-16 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
            value={question.points}
            onChange={(e) => set({ points: Number(e.target.value) || 0 })}
          />
        </label>
        <button type="button" className="ml-auto text-[var(--muted-foreground)] hover:text-destructive" aria-label={t("Remove question {{n}}", { n: index + 1 })} onClick={onRemove}>
          <X size={14} />
        </button>
      </div>
      <textarea
        aria-label={t("Question")}
        className="w-full rounded-sm border border-[var(--border)] bg-[var(--background)] p-2"
        rows={2}
        value={question.question}
        onChange={(e) => set({ question: e.target.value })}
      />
      {hasOptions && (
        <div className="grid gap-1 sm:grid-cols-2">
          {Object.entries(question.options).map(([key, text]) => (
            <label key={key} className="flex items-center gap-1.5">
              <span className="w-4 font-medium">{key}</span>
              <input
                className="h-8 w-full rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
                value={text}
                onChange={(e) => set({ options: { ...question.options, [key]: e.target.value } })}
              />
            </label>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2">
        <span className="shrink-0">{t("Answer")}</span>
        {question.question_type === "concept" ? (
          <select
            className="h-8 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
            value={question.correct_answer ?? ""}
            onChange={(e) => set({ correct_answer: e.target.value })}
          >
            <option value="">—</option>
            <option value="True">{t("True")}</option>
            <option value="False">{t("False")}</option>
          </select>
        ) : (
          <input
            className="h-8 w-full rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
            placeholder={hasOptions ? t("Option keys, e.g. B or A,C") : t("Reference answer for grading")}
            value={question.correct_answer ?? ""}
            onChange={(e) => set({ correct_answer: e.target.value })}
          />
        )}
      </label>
      <textarea
        aria-label={t("Explanation")}
        placeholder={t("Explanation (optional)")}
        className="w-full rounded-sm border border-[var(--border)] bg-[var(--background)] p-2"
        rows={1}
        value={question.explanation ?? ""}
        onChange={(e) => set({ explanation: e.target.value })}
      />
    </li>
  );
}

function GeneratePanel({
  onGenerated,
  onError,
}: {
  onGenerated: (questions: PracticeQuestion[]) => void;
  onError: (message: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [kbRef, setKbRef] = useState("");
  const [kbs, setKbs] = useState<{ ref: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  // Batch 3 §4: the material is a knowledge base, or a book and some chapters.
  const [source, setSource] = useState<"kb" | "book">("kb");
  const [book, setBook] = useState({ bookRef: "", chapterIds: [] as string[] });

  useEffect(() => {
    if (!open) return;
    let alive = true;
    listKnowledgeBases({ library: true })
      .then((rows) => {
        if (!alive) return;
        setKbs(
          rows.map((row) => {
            const extra = row as { ref?: string; kb_id?: string };
            return { ref: extra.ref || row.id || row.name, name: row.name };
          }),
        );
      })
      .catch(() => alive && setKbs([]));
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open) {
    return (
      <button type="button" className={actionClass} onClick={() => setOpen(true)}>
        <Sparkles size={13} />
        {t("Generate with AI")}
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-sm bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] p-3 text-[13px]">
      <textarea
        className="w-full rounded-sm border border-[var(--border)] bg-[var(--background)] p-2"
        rows={2}
        placeholder={source === "book" ? t("What should the questions cover? (optional with a book)") : t("What should the questions cover?")}
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label={t("Material")}>
        <label className="flex items-center gap-1">
          <input type="radio" checked={source === "kb"} onChange={() => setSource("kb")} />
          {t("Knowledge base")}
        </label>
        <label className="flex items-center gap-1">
          <input type="radio" checked={source === "book"} onChange={() => setSource("book")} />
          {t("Book")}
        </label>
      </div>
      {source === "book" && <BookSource value={book} onChange={setBook} />}
      <div className="flex flex-wrap items-center gap-3">
        {source === "kb" && <label className="flex items-center gap-1.5">
          {t("Knowledge base")}
          <select
            className="h-8 max-w-[220px] rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
            value={kbRef}
            onChange={(e) => setKbRef(e.target.value)}
          >
            <option value="">{t("None")}</option>
            {kbs.map((kb) => (
              <option key={kb.ref} value={kb.ref}>{kb.name}</option>
            ))}
          </select>
        </label>}
        <label className="flex items-center gap-1.5">
          {t("How many")}
          <input
            type="number"
            min={1}
            max={20}
            className="h-8 w-16 rounded-sm border border-[var(--border)] bg-[var(--background)] px-2"
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
          />
        </label>
        <button
          type="button"
          className={primaryClass}
          disabled={busy || (source === "book" ? !book.bookRef : !topic.trim())}
          onClick={() => {
            setBusy(true);
            generateQuestions({
              topic: topic.trim(), count, language: i18n.language?.startsWith("zh") ? "zh" : "en",
              ...(source === "book"
                ? { book_ref: book.bookRef, chapter_ids: book.chapterIds }
                : { kb_ref: kbRef || null }),
            })
              .then((questions) => {
                onGenerated(questions);
                setTopic("");
              })
              .catch((err) => onError(err instanceof Error ? t(err.message) : String(err)))
              .finally(() => setBusy(false));
          }}
        >
          <Sparkles size={13} />
          {busy ? t("Generating…") : t("Generate")}
        </button>
        <button type="button" className={actionClass} onClick={() => setOpen(false)}>
          {t("Close")}
        </button>
      </div>
      <p className="text-[12px] text-[var(--muted-foreground)]">{t("Generated questions are added to the draft; review them before publishing.")}</p>
    </div>
  );
}

/**
 * Follow-ups §3: a practice set opened from a course's report goes into the
 * course as its next "do this practice set" task (published at once with a
 * published course, otherwise with the course).
 */
function AddToCourse({ courseId, setId }: { courseId: string; setId: string }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "added">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getCourse(courseId)
      // Already one of the course's tasks: nothing to add.
      .then((course) => alive && setTitle((course.tasks ?? []).some((task) => task.target_id === setId) ? null : course.title))
      .catch(() => alive && setTitle(null));
    return () => {
      alive = false;
    };
  }, [courseId, setId]);

  // Not one's own course (or gone), or already in it: nothing to offer.
  if (title === null && state !== "added") return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-sm bg-[color-mix(in_srgb,var(--muted)_40%,transparent)] p-2 text-[13px]" data-testid="add-to-course">
      {state === "added" ? (
        <p role="status">{t("Added to the course")}</p>
      ) : (
        <button type="button" className={primaryClass} disabled={state === "busy"}
          onClick={() => {
            setState("busy");
            setError("");
            addCoursePracticeSet(courseId, setId)
              .then(() => setState("added"))
              .catch((err) => {
                setError(err instanceof Error ? t(err.message) : String(err));
                setState("idle");
              });
          }}>
          {t("Add to course “{{title}}”", { title })}
        </button>
      )}
      {error && <p role="alert" className="text-[12px] text-[var(--destructive)]">{error}</p>}
    </div>
  );
}

