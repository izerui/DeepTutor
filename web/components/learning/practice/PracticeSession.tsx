'use client'

import Markdown from '@/components/common/MarkdownRenderer'
import { practiceMarkdown } from '@/lib/practice-content'
import { randomUuid } from '@/lib/random-uuid'
import { WorkspaceLabel } from '../LibraryWorkspace'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, CheckCircle2, Flag, Loader2 } from 'lucide-react'
import { notify } from '@/lib/notifications'
import { setPendingPrompt } from '@/lib/pending-prompt'
import { browserPath } from '@/lib/workspace-scope'
import { formatDay, QuestionInsight, useReviewDay } from './QuestionInsight'
import {
  checkPracticeAnswer,
  explainPracticeMistake,
  getPracticeQuestion,
  PracticeRequestError,
  savePracticeReview,
  type PracticeInsight,
  type PracticeMistakeReason,
  type PracticeQuestion,
  type PracticeRef,
  type PracticeRating,
} from '@/lib/practice-api'

const RATINGS: { value: PracticeRating; label: string; description: string }[] = [
  { value: 'again', label: 'Again', description: 'Practice again this round' },
  { value: 'hard', label: 'Hard', description: 'I needed a hint' },
  { value: 'good', label: 'Mastered', description: 'Review in a few days' },
  { value: 'easy', label: 'Easy', description: 'I knew it confidently' },
]

export function PracticeSession({
  ids,
  questions,
  onClose,
  backLabel,
  withContext = false,
  bare = false,
}: {
  ids?: number[]
  questions?: PracticeRef[]
  onClose: () => void
  backLabel?: string
  /** Practice page layout: the question with "Up next" on the left, its history on the right. */
  withContext?: boolean
  /** Just the question, for a detail column that has its own title and history. */
  bare?: boolean
}) {
  const [queue, setQueue] = useState<PracticeRef[]>(
    () => questions ?? (ids ?? []).map(id => ({ id }))
  )
  const [total] = useState(queue.length)
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState(0)
  const [saving, setSaving] = useState(false)
  const [nextDue, setNextDue] = useState<number | null>(null)
  const [insight, setInsight] = useState<PracticeInsight | null>(null)
  const [insightRevision, setInsightRevision] = useState(0)
  // When the previous question was saved and rescheduled, say when it returns.
  const [lastScheduled, setLastScheduled] = useState<number | null>(null)
  const dueDates = useRef(new Map<string, number>())
  const complete = index >= queue.length
  const current = complete ? null : queue[index]
  // Answering it again this round: the same question goes to the end of the queue.
  const requeue = () => setQueue(items => [...items, items[index]])
  const advance = () => {
    setIndex(value => value + 1)
    setInsightRevision(value => value + 1)
  }
  const turn = current && (
    <PracticeTurn
      key={`${index}:${current.content_workspace_id}:${current.id}`}
      id={current.id}
      workspaceId={current.content_workspace_id}
      workspaceName={current.content_workspace_name}
      position={withContext ? { index: index + 1, total: queue.length } : undefined}
      insight={withContext && insight?.entry_id === current.id ? insight : null}
      bare={bare}
      onBusy={setSaving}
      onSaved={(due, rating, again) => {
        setLastScheduled(rating === 'again' ? null : due)
        if (rating === 'again' && again) requeue()
        else setSaved(value => value + 1)
        if (due !== null) {
          dueDates.current.set(JSON.stringify([current.content_workspace_id, current.id]), due)
          setNextDue(Math.min(...dueDates.current.values()))
        }
        notify(
          rating === 'again'
            ? again
              ? t('This question comes back at the end of this round.')
              : t('Mistake noted. It comes back on its next review.')
            : t('Saved. The mistake history is kept.'),
          { tone: rating === 'again' ? 'info' : 'success' }
        )
        advance()
      }}
      onAgain={() => {
        requeue()
        notify(t('This question comes back at the end of this round.'))
        advance()
      }}
      onSkip={() => {
        // Skipped questions come back at the end of this round, still due.
        requeue()
        notify(t('Skipped. It comes back at the end of this round.'))
        advance()
      }}
    />
  )
  const done = complete ? (
    <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
      <CheckCircle2 className="mx-auto mb-4 text-[var(--success)]" size={32} />
      <h2 className="text-2xl font-semibold">{t('Practice complete')}</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        {t('{{count}} reviews saved. Your next review dates have been updated.', {
          count: saved,
        })}
      </p>
      {nextDue && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t('Next review: {{date}}', { date: new Date(nextDue * 1000).toLocaleDateString() })}
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-6 rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground"
      >
        {backLabel ?? t('Back to practice')}
      </button>
    </div>
  ) : null
  if (bare) return <div className="dt-practice-bare">{done ?? turn}</div>
  if (withContext) {
    const upNext = queue.slice(index + 1).filter(
      (item, position, rest) => rest.findIndex(other => other.id === item.id && other.content_workspace_id === item.content_workspace_id) === position && !(item.id === current?.id && item.content_workspace_id === current?.content_workspace_id)
    )
    return (
      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {done ?? turn}
          {!complete && upNext.length > 0 && (
            <section aria-labelledby="practice-up-next">
              <h3 id="practice-up-next" className="mb-2 text-[12px] text-muted-foreground">
                {t('Up next')}
              </h3>
              <ul className="space-y-2">
                {upNext.slice(0, 6).map((item, position) => (
                  <li
                    key={`${item.content_workspace_id}:${item.id}`}
                    className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium">
                        {item.title ? practicePlainText(item.title) : t('Question {{n}}', { n: item.id })}
                      </p>
                      <p className="text-[12px] text-muted-foreground">
                        {item.mistake ? t('Open mistake') : t('Due for review')}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                      {index + position + 2} / {queue.length}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {current && (
          <aside className="min-w-0">
            <QuestionInsight
              id={current.id}
              workspaceId={current.content_workspace_id}
              revision={insightRevision}
              onLoaded={setInsight}
            />
          </aside>
        )}
      </section>
    )
  }
  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={15} />
          {backLabel ?? t('Back to practice')}
        </button>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {t('{{count}} remaining', { count: Math.max(total - saved, 0) })}
        </p>
      </div>
      <progress
        max={total || 1}
        value={saved}
        aria-label={t('Practice progress')}
        className="mb-6 h-1.5 w-full accent-primary"
      />
      {lastScheduled ? (
        <p role="status" className="-mt-3 mb-4 text-xs text-muted-foreground">
          {t('Saved')} · {t('Next review: {{date}}', { date: new Date(lastScheduled * 1000).toLocaleDateString() })}
        </p>
      ) : null}
      {done ?? turn}
    </section>
  )
}

/** One line of question text for a list: markdown and math markers removed. */
function practicePlainText(text: string) {
  return text.replace(/[#*_`>$\\]/g, '').replace(/\s+/g, ' ').trim()
}

function PracticeTurn({
  id,
  workspaceId,
  workspaceName,
  position,
  insight,
  bare = false,
  onSaved,
  onAgain,
  onSkip,
  onBusy,
}: {
  id: number
  workspaceId?: string
  workspaceName?: string
  /** Practice page: "Today's review 1 / 3" with a progress bar inside the card. */
  position?: { index: number; total: number }
  insight?: PracticeInsight | null
  /** The question itself is already on screen: only the ways to answer. */
  bare?: boolean
  /** ``again``: an "again" rating also brings it back at the end of this round. */
  onSaved: (due: number | null, rating: PracticeRating, again: boolean) => void
  /** Answer it once more this round without saving a review. */
  onAgain: () => void
  onSkip: () => void
  onBusy: (busy: boolean) => void
}) {
  const { t, i18n } = useTranslation()
  const reviewDay = useReviewDay()
  const [question, setQuestion] = useState<PracticeQuestion | null>(null)
  const [answer, setAnswer] = useState('')
  // "Write it in your own words": a choice question answered as free text, judged by the learner.
  const [ownWords, setOwnWords] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [correct, setCorrect] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [reload, setReload] = useState(0)
  // Prototype 这次的错因: written for this wrong answer, separately from the review.
  const [mistakeReason, setMistakeReason] = useState<
    'loading' | PracticeMistakeReason | null
  >(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const pending = useRef(false)
  const submission = useRef<{
    request_id: string
    version: number
    rating: PracticeRating
    answer: string
    self_report?: boolean
  } | null>(null)
  useEffect(() => {
    let active = true
    void getPracticeQuestion(id, workspaceId)
      .then(result => {
        if (active) setQuestion(result)
      })
      .catch(err => {
        if (active) setError(String(err.message || err))
      })
    return () => {
      active = false
    }
  }, [id, reload, workspaceId])
  /** Ask why this answer is wrong; the reason is stored on review ``requestId``. */
  function explainMistake(requestId: string, shown: boolean) {
    if (shown) setMistakeReason('loading')
    void explainPracticeMistake(id, { request_id: requestId, answer }, workspaceId)
      .then(result => {
        if (shown && mounted.current) setMistakeReason(result)
      })
      .catch(() => {
        // Never blocks the review: no reason is simply no line.
        if (shown && mounted.current) setMistakeReason(null)
      })
  }
  async function reveal() {
    if (pending.current || !question) return
    pending.current = true
    setBusy(true)
    onBusy(true)
    setError('')
    try {
      if (ownWords) {
        // Own words are compared with the reference by the learner, not checked.
        setCorrect(null)
        setRevealed(true)
        return
      }
      const verdict = await checkPracticeAnswer(id, answer, workspaceId)
      setCorrect(verdict.correct)
      setRevealed(true)
      if (verdict.correct === false) {
        // A checked-wrong answer can only be saved as "again", so its review
        // payload is known now: the reason is written for that request ID and
        // lands on the review whichever button saves it.
        const payload = {
          request_id: randomUuid(),
          version: question.state.version,
          rating: 'again' as const,
          answer,
          self_report: false,
        }
        submission.current = payload
        explainMistake(payload.request_id, true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      pending.current = false
      setBusy(false)
      onBusy(false)
    }
  }
  async function rate(rating: PracticeRating, selfReport = false, again = true, then?: () => void) {
    if (pending.current || !question || conflict) return
    pending.current = true
    setBusy(true)
    onBusy(true)
    setError('')
    // Retrying a lost response must reuse its ID and exact payload. A
    // different choice is a new submission, not a retry of the old one.
    const previous = submission.current
    const payload =
      previous &&
      previous.rating === rating &&
      previous.answer === answer &&
      previous.self_report === selfReport &&
      previous.version === question.state.version
        ? previous
        : {
            request_id: randomUuid(),
            version: question.state.version,
            rating,
            answer,
            self_report: selfReport,
          }
    submission.current = payload
    try {
      const result = await savePracticeReview(id, payload, workspaceId)
      // A self-assessed answer rated wrong or shaky: its reason is written for
      // the question's history (the session has already moved on).
      if (correct === null && (rating === 'again' || rating === 'hard')) {
        explainMistake(payload.request_id, false)
      }
      then?.()
      onSaved(result.due_at, result.rating, again)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      if (err instanceof PracticeRequestError && err.status === 409) setConflict(true)
      // The server answered and refused it: resending the same payload can
      // only fail again, so the next attempt starts a fresh submission.
      else if (err instanceof PracticeRequestError && err.status >= 400 && err.status < 500) {
        submission.current = null
      }
    } finally {
      pending.current = false
      setBusy(false)
      onBusy(false)
    }
  }
  function reset() {
    setQuestion(null)
    setAnswer('')
    setRevealed(false)
    setCorrect(null)
    setError('')
    setConflict(false)
    setOwnWords(false)
    setMistakeReason(null)
    submission.current = null
    setReload(value => value + 1)
  }
  /** Ask the tutor about this question: the review is saved first, then chat opens with it. */
  function askTutor() {
    if (!entry) return
    void rate('again', false, false, () => {
      setPendingPrompt(
        t('I got this practice question wrong. Help me see where my thinking went off, without just giving the answer.') +
          '\n\n' +
          entry.question +
          (answer ? `\n\n${t('My answer: {{answer}}', { answer })}` : '')
      )
      window.location.assign(browserPath('/chat'))
    })
  }
  const entry = question?.entry
  const multi =
    entry?.question_type === 'multi_choice' || entry?.question_type === 'multiple_select'
  const choices = Object.entries(entry?.options || {})
  // The answer saved on an earlier attempt, when it is not the one just given.
  const lastAnswer = (() => {
    const previous = entry?.practice?.last_answer?.trim() || ''
    return previous && previous !== answer.trim() ? previous : ''
  })()
  const revealedKeys = (entry?.correct_answer || '')
    .split(',')
    .map(value => value.trim().toUpperCase())
    .filter(Boolean)
  const kind = insight?.open_mistake || question?.state.is_mistake ? 'mistake' : 'due'
  const context = [
    position && t("Today's review {{index}} / {{total}}", position),
    insight?.course_name,
    insight?.mastery?.name,
  ].filter(Boolean)
  const choiceMode = choices.length > 0 && !ownWords
  const freshReason =
    correct === false && mistakeReason && mistakeReason !== 'loading' && mistakeReason.reason
      ? mistakeReason
      : null
  return (
    <div className={bare ? '' : 'rounded-lg border border-border bg-card p-5 sm:p-8'}>
      {position && (
        <div className="mb-6 flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-full px-2 py-0.5 text-[12px] ${kind === 'mistake' ? 'bg-destructive-soft text-destructive' : 'bg-warning-surface text-warning-foreground'}`}
          >
            {kind === 'mistake' ? t('Open mistake') : t('Due for review')}
          </span>
          <span className="min-w-0 text-[12px] text-muted-foreground">{context.join(' · ')}</span>
          <span
            role="progressbar"
            aria-label={t('Practice progress')}
            aria-valuemin={0}
            aria-valuemax={position.total}
            aria-valuenow={position.index - 1}
            className="ml-auto h-1.5 w-36 overflow-hidden rounded-full bg-[var(--inset)]"
          >
            <span
              className="block h-full rounded-full bg-[var(--brand)]"
              style={{ width: `${Math.round(((position.index - 1) / (position.total || 1)) * 100)}%` }}
            />
          </span>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-4 rounded-sm bg-destructive/5 p-3 text-sm text-destructive">
          <p>{error}</p>
          {(conflict || !entry) && (
            <button type="button" onClick={reset} className="mt-2 underline">
              {t('Reload question')}
            </button>
          )}
        </div>
      )}
      {!entry ? (
        <p role="status" className="py-8 text-sm text-muted-foreground">
          {t('Loading…')}
        </p>
      ) : (
        <>
          {!position && !bare && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{entry.material_title || t('Practice')}</span>
              {workspaceId !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <WorkspaceLabel
                    row={{ content_workspace_id: workspaceId, content_workspace_name: workspaceName }}
                  />
                </>
              )}
              {entry.categories?.map(tag => (
                <span key={tag.id} className="rounded-full bg-muted px-2 py-1">
                  {tag.name}
                </span>
              ))}
            </div>
          )}
          {!bare && (
            <div className="text-[20px] font-semibold leading-relaxed text-[var(--foreground)]">
              <Markdown
                learningTextSize={20}
                content={practiceMarkdown(entry.question)}
                allowHtml={false}
                className="[overflow-wrap:anywhere] [&_pre]:max-w-full [&_pre]:overflow-x-auto"
              />
            </div>
          )}
          {multi && choiceMode && (
            <p className="mt-3 text-xs text-muted-foreground">{t('Select all correct answers')}</p>
          )}
          {choiceMode ? (
            <fieldset
              disabled={revealed || busy}
              className={`grid gap-2.5 ${bare ? '' : 'mt-6'} ${!bare && choices.every(([, text]) => text.length <= 40) ? 'md:grid-cols-2' : ''}`}
            >
              <legend className="sr-only">{t('Your answer')}</legend>
              {choices.map(([key, text]) => {
                const selected = multi ? answer.split(',').includes(key) : answer === key
                // Once revealed, mark the reference keys green and a wrong pick red.
                const isKey = revealed && revealedKeys.includes(key)
                const wrongPick = revealed && selected && !isKey
                const tone = isKey
                  ? 'border-[var(--success)] bg-[var(--success-surface)]'
                  : wrongPick
                    ? 'border-[var(--destructive)] bg-[color-mix(in_srgb,var(--destructive)_7%,var(--card))]'
                    : selected
                      ? 'border-[var(--foreground)] shadow-[inset_0_0_0_1px_var(--foreground)]'
                      : 'border-border hover:border-[var(--ring)]'
                const letterTone = isKey
                  ? 'bg-[var(--success)] text-white'
                  : wrongPick
                    ? 'bg-[var(--destructive)] text-white'
                    : selected
                      ? 'bg-[var(--foreground)] text-[var(--background)]'
                      : 'bg-[var(--muted)] text-[var(--muted-foreground)]'
                return (
                  <label
                    key={key}
                    className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-lg border bg-[var(--card)] px-4 py-3 text-[15px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)] ${tone}`}
                  >
                    <input
                      type={multi ? 'checkbox' : 'radio'}
                      name={`practice-${id}`}
                      checked={selected}
                      value={key}
                      onChange={() =>
                        setAnswer(
                          multi
                            ? (selected
                                ? answer.split(',').filter(value => value !== key)
                                : [...answer.split(',').filter(Boolean), key]
                              )
                                .sort()
                                .join(',')
                            : key
                        )
                      }
                      className="sr-only"
                    />
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${letterTone}`}
                    >
                      {key}
                    </span>
                    <div className="min-w-0 leading-normal [&_p]:m-0">
                      <Markdown learningTextSize={16} content={practiceMarkdown(text)} allowHtml={false} />
                    </div>
                  </label>
                )
              })}
            </fieldset>
          ) : (
            <label className={`block text-sm font-medium ${bare ? '' : 'mt-6'}`}>
              {ownWords ? t('Your working, in your own words') : t('Your answer')}
              <textarea
                value={answer}
                onChange={event => setAnswer(event.target.value)}
                disabled={revealed || busy}
                maxLength={20000}
                rows={5}
                placeholder={t('Try recalling the answer before revealing it.')}
                className="mt-2 block w-full resize-y rounded-lg border border-border bg-background p-3 font-normal outline-none focus:border-primary"
              />
            </label>
          )}
          {!revealed ? (
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busy || (choiceMode && !answer)}
                onClick={() => void reveal()}
                className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {busy ? t('Checking…') : t('Submit and see the answer')}
              </button>
              <button
                type="button"
                onClick={onSkip}
                disabled={busy}
                className="rounded-full border border-border bg-[var(--card)] px-5 py-2.5 text-sm hover:bg-[var(--secondary)]"
              >
                {t('Skip for now')}
              </button>
              {choices.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setOwnWords(value => !value)
                    setAnswer('')
                  }}
                  className="ml-auto text-[12px] text-muted-foreground hover:text-foreground hover:underline"
                >
                  {ownWords ? t('Choose an option instead') : t('Or write your working in your own words')}
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 space-y-5 border-t border-border pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] ${
                    correct === true
                      ? 'bg-success-surface text-success-foreground'
                      : correct === false
                        ? 'bg-destructive-soft text-destructive'
                        : 'bg-[var(--inset)] text-muted-foreground'
                  }`}
                >
                  {correct === null
                    ? t('Compare your answer with the reference')
                    : correct
                      ? t('Correct')
                      : t('Not quite')}
                </span>
                {correct !== null && (
                  <span className="text-[12px] text-muted-foreground">
                    {correct
                      ? insight?.open_mistake || question?.state.is_mistake
                        ? t('This mistake meets the bar to be closed')
                        : t('Saved as recalled')
                      : t('The cause is noted. This question stays in your mistakes.')}
                  </span>
                )}
              </div>
              <div className="rounded-lg bg-[var(--inset)] p-4 text-sm">
                <p className="mb-1 text-[12px] text-muted-foreground">{t('Answer and explanation')}</p>
                <Markdown
                  learningTextSize={16}
                  content={
                    entry.correct_answer ||
                    t('No reference answer was saved. Use the original source to check your work.')
                  }
                />
                {entry.explanation && (
                  <div className="mt-3 border-t border-[var(--inset-border)] pt-3">
                    <Markdown learningTextSize={16} content={entry.explanation} />
                  </div>
                )}
                {correct === false && mistakeReason === 'loading' && (
                  <p role="status" className="mt-3 flex items-center gap-2 text-[12px] text-muted-foreground">
                    <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                    {t('Working out what went wrong this time…')}
                  </p>
                )}
                {freshReason && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-destructive-soft px-3.5 py-2.5 text-destructive-text">
                    <Flag size={15} className="mt-[3px] shrink-0" aria-hidden="true" />
                    <span>
                      {t('What went wrong this time: {{reason}}.', { reason: freshReason.reason })}
                      {freshReason.same_as_at
                        ? ` ${t('Same kind of mistake as on {{date}}.', {
                            date: formatDay(freshReason.same_as_at, i18n.language),
                          })}`
                        : ''}
                    </span>
                  </div>
                )}
              </div>
              {lastAnswer || (entry.ai_judgment && !freshReason) ? (
                <div className="space-y-2 rounded-lg border border-border bg-[var(--card)] p-4 text-sm">
                  {lastAnswer ? (
                    <p>
                      <span className="text-muted-foreground">{t('Your last answer')}：</span>
                      <span className="font-medium">{lastAnswer}</span>
                    </p>
                  ) : null}
                  {/* The original attempt's judgment, until a reason for this answer exists. */}
                  {entry.ai_judgment && !freshReason ? (
                    <div>
                      <p className="mb-1 text-muted-foreground">{t('AI Judgment')}</p>
                      <Markdown learningTextSize={15} content={entry.ai_judgment} allowHtml={false} />
                    </div>
                  ) : null}
                </div>
              ) : null}
              {correct !== null ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  {correct ? (
                    <>
                      <button
                        type="button"
                        disabled={busy || conflict}
                        onClick={() => void rate('good')}
                        className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                      >
                        {t('Mastered · Next question')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onAgain}
                        className="rounded-full border border-border bg-[var(--card)] px-5 py-2.5 text-sm hover:bg-[var(--secondary)]"
                      >
                        {t('Practice again this round')}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy || conflict}
                        onClick={() => void rate('again')}
                        className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                      >
                        {t('Practice again this round')}
                      </button>
                      <button
                        type="button"
                        disabled={busy || conflict}
                        onClick={() => void rate('again', false, false)}
                        className="rounded-full border border-border bg-[var(--card)] px-5 py-2.5 text-sm hover:bg-[var(--secondary)]"
                      >
                        {t('Practice later')}
                      </button>
                      <button
                        type="button"
                        disabled={busy || conflict}
                        onClick={askTutor}
                        className="rounded-full border border-border bg-[var(--card)] px-5 py-2.5 text-sm hover:bg-[var(--secondary)]"
                      >
                        {t('Ask the tutor')}
                      </button>
                    </>
                  )}
                  {insight && (
                    <span className="ml-auto text-[12px] text-muted-foreground">
                      {t('Next review: {{date}}', {
                        date: reviewDay(correct ? insight.preview.good : insight.preview.again),
                      })}
                    </span>
                  )}
                </div>
              ) : (
                <div>
                  <h3 className="text-sm font-medium">{t('How well did you remember?')}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t('Mastered questions leave this round and return when your next review is due.')}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {RATINGS.map(rating => (
                      <button
                        key={rating.value}
                        aria-label={`${t(rating.label)} ${t(rating.description)}`}
                        type="button"
                        disabled={
                          busy ||
                          conflict ||
                          (!!submission.current && submission.current.rating !== rating.value)
                        }
                        onClick={() => void rate(rating.value, ownWords)}
                        className="rounded-lg border border-border bg-[var(--card)] p-3 text-left transition hover:border-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <span className="block text-sm font-semibold">{t(rating.label)}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {t(rating.description)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {busy && (
                <p role="status" className="flex items-center gap-2 text-sm">
                  <Loader2 size={15} className="animate-spin" />
                  {t('Saving review…')}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
