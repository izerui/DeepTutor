'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import {
  CheckCircle2,
  ClipboardList,
  Flag,
  Upload,
} from 'lucide-react'
import Modal from '@/components/common/Modal'
import { UnderTabs } from '@/components/layout/AreaTabs'
import { PageContainer, PageHeader, pageActionClass } from '@/components/layout/FeaturePage'
import { listNotebookEntries } from '@/lib/notebook-api'
import { DataTable, NameCell, ProgressCell, type Column } from '@/shared/ui/DataTable'
import { LoadingCard, LoadingRows } from '@/shared/ui/LoadingRows'
import { Readout } from '@/shared/ui/Panel'
import { QuestionBankSection } from '@/components/space/question-bank'
import { useChatWorkspaces } from '@/hooks/useChatWorkspaces'
import { listCourses, type StudyCourse } from '@/lib/courses-api'
import { notify } from '@/lib/notifications'
import {
  getPracticeAnalytics,
  getPracticeQueue,
  getPracticeSummary,
  type PracticeAnalytics,
  type PracticeRef,
  type PracticeSummary,
} from '@/lib/practice-api'
import { listAssigned, type AssignedSet } from '@/lib/practice-sets-api'
import { practiceRoute, questionBankRoute } from '@/lib/learning-routes'
import { activeWorkspaceId } from '@/lib/workspace-scope'
import { LearningEmptyState, LearningErrorState, LearningSkeleton } from '../LearningShell'
import { useLearningCreation } from '../LibraryWorkspace'
import { PracticeImport } from './PracticeImport'
import { PracticeInsights } from './PracticeInsights'
import { PracticeSession } from './PracticeSession'
import { useReviewDay } from './QuestionInsight'

type Tab = 'today' | 'bank' | 'mistakes' | 'sets' | 'stats'
const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Due for review' },
  { key: 'mistakes', label: 'Not right yet' },
  { key: 'bank', label: 'All questions' },
  { key: 'sets', label: 'Practice sets' },
  { key: 'stats', label: 'Practice analytics' },
]
const isTab = (value: string | null): value is Tab => TABS.some(tab => tab.key === value)

/**
 * The mistake book (docs/design/prototype/mistakes.html): what is due, what is
 * not right yet, every question, the practice sets one joined and the numbers,
 * as tabs under one title. ``?tab=`` keeps the tab, ``?course=`` the subject.
 */
export function PracticeHub({ library = false }: { library?: boolean } = {}) {
  const { t } = useTranslation()
  const router = useRouter()
  const search = useSearchParams()
  const tabs = library ? TABS.filter(item => item.key === 'bank' || item.key === 'mistakes') : TABS
  // ``?view=`` is how older links to the question bank named its two lists.
  const asked = search.get('tab') ?? search.get('view')
  const tab: Tab = isTab(asked) && tabs.some(item => item.key === asked) ? asked : library ? 'bank' : 'today'
  const courseId = search.get('course')?.trim() || ''
  const { workspaces } = useChatWorkspaces()
  // Without a subject, the scope is a workspace: all of them ("*") or one.
  const [workspace, setWorkspace] = useState(library ? activeWorkspaceId() : '*')
  const scopeWorkspace = courseId ? undefined : workspace
  const [courses, setCourses] = useState<StudyCourse[]>([])
  const [summary, setSummary] = useState<PracticeSummary | null>(null)
  const [sets, setSets] = useState<AssignedSet[] | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [importing, setImporting] = useState(search.get('create') === '1')
  const creation = useLearningCreation(() => setImporting(true))
  const sequence = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++sequence.current
    try {
      const next = await getPracticeSummary(courseId, scopeWorkspace)
      if (request !== sequence.current) return
      setSummary(next)
      setError(
        next.unavailable_workspaces?.length
          ? t('Some workspaces could not be loaded. Available content is shown.')
          : ''
      )
    } catch (err) {
      if (request === sequence.current) setError(err instanceof Error ? err.message : String(err))
    }
  }, [courseId, scopeWorkspace, t])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 60000)
    window.addEventListener('focus', refresh)
    return () => {
      // Invalidate requests when the scope changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      sequence.current++
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh, revision])

  useEffect(() => {
    let active = true
    listCourses()
      .then(rows => active && setCourses(rows.filter(course => course.status !== 'archived')))
      .catch(() => undefined)
    listAssigned()
      .then(rows => active && setSets(rows))
      .catch(() => active && setSets([]))
    return () => {
      active = false
    }
  }, [revision])

  const go = (next: { tab?: Tab; course?: string | null }) => {
    const params = new URLSearchParams(search.toString())
    params.delete('view')
    if (next.tab) {
      if (next.tab === (library ? 'bank' : 'today')) params.delete('tab')
      else params.set('tab', next.tab)
    }
    if (next.course !== undefined) {
      if (next.course) params.set('course', next.course)
      else params.delete('course')
    }
    params.delete('create')
    router.replace((library ? questionBankRoute : practiceRoute)(params), { scroll: false })
  }

  const counts: Record<Tab, number | null> = {
    today: summary?.due ?? null,
    bank: summary?.total ?? null,
    mistakes: summary ? (summary.open_mistakes ?? summary.mistakes) : null,
    sets: sets?.length ?? null,
    stats: null,
  }
  const scopeValue = courseId ? `course:${courseId}` : `ws:${workspace}`
  const scopeSelect = (
    <label className="contents">
      <select
        aria-label={t('Review scope')}
        value={scopeValue}
        onChange={event => {
          const [kind, value] = [
            event.target.value.slice(0, event.target.value.indexOf(':')),
            event.target.value.slice(event.target.value.indexOf(':') + 1),
          ]
          setSummary(null)
          if (kind === 'course') go({ course: value })
          else {
            setWorkspace(value)
            go({ course: null })
          }
        }}
        className="h-9 max-w-[220px] rounded-sm border border-border bg-[var(--card)] px-3 text-[14px] text-foreground shadow-[var(--shadow-control)] outline-none"
      >
        {library ? <option value={`ws:${workspace}`}>{t('All subjects')}</option> : (
          <>
            <option value="ws:*">{t('All workspaces')}</option>
            <option value="ws:">{t('Default workspace')}</option>
          </>
        )}
        {workspaces
          .filter(row => !row.archived && !library)
          .map(row => (
            <option key={row.workspace_id} value={`ws:${row.workspace_id}`}>
              {row.display_name}
            </option>
          ))}
        {courses.length > 0 && (
          <optgroup label={t('My subjects')}>
            {courses.map(course => (
              <option key={course.id} value={`course:${course.id}`}>
                {t('Only {{name}}', { name: course.name })}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  )

  const header = (
    <>
      <PageHeader
        title={t(library ? 'Question Bank' : 'Mistake book')}
        action={
          <>
            {scopeSelect}
            <button type="button" onClick={creation.begin} className={pageActionClass('secondary')}>
              <Upload size={16} strokeWidth={1.8} aria-hidden />
              {t('Import questions')}
            </button>
          </>
        }
      />
      <UnderTabs
        label={t(library ? 'Question Bank' : 'Mistake book')}
        className="-mt-1 mb-4"
        items={tabs.map(item => ({
          key: item.key,
          label: t(item.label),
          count: counts[item.key],
          active: tab === item.key,
          onSelect: () => go({ tab: item.key }),
        }))}
      />
      {error && <LearningErrorState message={error} onRetry={() => void refresh()} />}
      {(tab === 'bank' || tab === 'mistakes') && workspace === '*' && !courseId && workspaces.some(row => !row.archived) ? (
        <p className="mb-3 text-[13px] text-muted-foreground">{t('This list shows the current workspace.')}</p>
      ) : null}
    </>
  )
  return (
    <>
      {creation.dialog}
      <Modal isOpen={importing} onClose={() => setImporting(false)} title={t('Import questions')} width="md">
        <div className="p-5">
          <PracticeImport
            bare
            initialTarget={tab === 'mistakes' ? 'mistakes' : 'bank'}
            courseId={courseId}
            onClose={() => setImporting(false)}
            onImported={message => {
              setImporting(false)
              setRevision(value => value + 1)
              notify(message, { tone: 'success' })
            }}
          />
        </div>
      </Modal>
      {tab === 'bank' || tab === 'mistakes' ? (
        <BankPanel
          key={`${tab}:${courseId}`}
          header={header}
          tab={tab}
          courseId={courseId}
          initialQuestion={library ? Number(search.get('question')) || 0 : 0}
          revision={revision}
          onChanged={refresh}
        />
      ) : (
        <div className="h-full overflow-y-auto bg-[var(--background)] [scrollbar-gutter:stable]" data-feature-page>
          <PageContainer>
            {header}
            {tab === 'today' && (
              <TodayReview
                key={`${scopeValue}:${revision}`}
                questionId={Number(search.get('question')) || 0}
                courseId={courseId}
                workspace={scopeWorkspace}
                summary={summary}
                onChanged={() => void refresh()}
                onOpenMistakes={() => go({ tab: 'mistakes' })}
              />
            )}
            {tab === 'sets' && <JoinedSets sets={sets} />}
            {tab === 'stats' && <PracticeStats courseId={courseId} workspace={scopeWorkspace} revision={revision} />}
          </PageContainer>
        </div>
      )}
    </>
  )
}

/** The list of questions; a chosen few are practised in its place, then the list comes back. */
function BankPanel({ header, tab, courseId, initialQuestion, revision, onChanged }: { header: ReactNode; tab: 'bank' | 'mistakes'; courseId: string; initialQuestion: number; revision: number; onChanged: () => void }) {
  const [session, setSession] = useState<number[] | null>(() => (Number.isSafeInteger(initialQuestion) && initialQuestion > 0 ? [initialQuestion] : null))
  const [round, setRound] = useState(0)
  const { t } = useTranslation()
  if (session)
    return (
      <div className="h-full overflow-y-auto bg-[var(--background)] [scrollbar-gutter:stable]" data-feature-page>
        <PageContainer>
          <PracticeSession
            ids={session}
            backLabel={t('Back to the list')}
            onClose={() => {
              setSession(null)
              setRound(value => value + 1)
              onChanged()
            }}
          />
        </PageContainer>
      </div>
    )
  return (
    <QuestionBankSection
      key={`${revision}:${round}`}
      header={header}
      courseId={courseId}
      initialScope={tab === 'mistakes' ? OPEN_MISTAKES : undefined}
      onChanged={onChanged}
      onPractice={setSession}
    />
  )
}
const OPEN_MISTAKES = { kind: 'unresolved' } as const

function TodayReview({
  questionId,
  courseId,
  workspace,
  summary,
  onChanged,
  onOpenMistakes,
}: {
  /** ``?question=``: practise this one question first (a link from the bank or a notice). */
  questionId: number
  courseId: string
  workspace?: string
  summary: PracticeSummary | null
  onChanged: () => void
  onOpenMistakes: () => void
}) {
  const { t } = useTranslation()
  const reviewDay = useReviewDay()
  const linked = Number.isSafeInteger(questionId) && questionId > 0
  // A linked question is practised first; the next round loads today's queue.
  const [queue, setQueue] = useState<PracticeRef[] | null>(() => (linked ? [{ id: questionId }] : null))
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  // Open mistakes are practised from here too: a mistake made today is not due
  // until tomorrow, and "done" alone hides it from the learner who just made it.
  const [mistakeIds, setMistakeIds] = useState<number[] | null>(null)
  const [startingMistakes, setStartingMistakes] = useState(false)
  const nextRound = () => {
    setQueue(null)
    setError('')
    setMistakeIds(null)
    setRound(value => value + 1)
  }
  const practiseMistakes = () => {
    if (startingMistakes) return
    setStartingMistakes(true)
    listNotebookEntries({ is_correct: false, resolved: false, course_id: courseId || undefined, limit: 20 })
      .then(res => {
        const ids = res.items.map(item => item.id)
        if (ids.length) setMistakeIds(ids)
        else onOpenMistakes()
      })
      .catch(err => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setStartingMistakes(false))
  }
  useEffect(() => {
    let active = true
    if (linked && round === 0) return
    getPracticeQueue(courseId, workspace)
      .then(rows => {
        if (!active) return
        setQueue(
          rows.map(row => ({
            id: row.entry.id,
            content_workspace_id: row.content_workspace_id,
            content_workspace_name: row.content_workspace_name,
            title: row.entry.question,
            mistake: Boolean(row.state.is_mistake),
          }))
        )
      })
      .catch(err => active && setError(err instanceof Error ? err.message : String(err)))
    return () => {
      active = false
    }
  }, [courseId, workspace, round, linked])

  if (error) return <LearningErrorState message={error} onRetry={nextRound} />
  if (mistakeIds)
    return (
      <PracticeSession
        ids={mistakeIds}
        onClose={() => {
          nextRound()
          onChanged()
        }}
      />
    )
  if (!queue) return <LoadingRows><LoadingCard lines={2} /></LoadingRows>
  if (!queue.length) {
    const open = summary?.open_mistakes ?? 0
    const nextDue = summary?.next_due_at
      ? t('Next review: {{date}}', { date: reviewDay(summary.next_due_at) })
      : t('Questions you get wrong come back here the next day.')
    if (open > 0)
      return (
        <div className="rounded-lg border border-border bg-card px-6 py-12 text-center" data-testid="practice-open-mistakes">
          <Flag className="mx-auto mb-4 text-[var(--destructive)]" size={28} />
          <h2 className="text-2xl font-semibold">
            {t('{{count}} questions still wrong', { count: open })}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {t('Nothing is due for review today. While they are fresh, go through them once now; they also come back on schedule.')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={practiseMistakes} disabled={startingMistakes} className={pageActionClass('primary')}>
              {startingMistakes ? t('Opening') : t('Go through them now')}
            </button>
            <button type="button" onClick={onOpenMistakes} className={pageActionClass('secondary')}>
              {t('See the mistakes')}
            </button>
          </div>
          <p className="mt-4 text-[12px] text-muted-foreground">{nextDue}</p>
        </div>
      )
    return (
      <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-[var(--success)]" size={30} />
        <h2 className="text-2xl font-semibold">{t("Today's review is done")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{nextDue}</p>
      </div>
    )
  }
  return (
    <PracticeSession
      key={round}
      withContext
      questions={queue}
      onClose={() => {
        nextRound()
        onChanged()
      }}
    />
  )
}

function JoinedSets({ sets }: { sets: AssignedSet[] | null }) {
  const { t } = useTranslation()
  const router = useRouter()
  if (!sets) return <LearningSkeleton count={3} />
  if (!sets.length)
    return (
      <LearningEmptyState
        icon={<ClipboardList size={20} aria-hidden="true" />}
        title={t('You have not joined any practice sets yet.')}
        action={<Link href="/market?kind=practice_set" className="dt-link">{t('Find practice sets in the learning market')}</Link>}
      />
    )
  const href = (set: AssignedSet) => `/practice-sets?set=${encodeURIComponent(set.id)}`
  const columns: Column<AssignedSet>[] = [
    { key: 'name', header: t('Practice set'), sort: set => set.title, cell: set => <NameCell title={set.title} detail={[set.provenance?.name ?? set.teacher, t('{{count}} questions', { count: set.question_count ?? 0 })].filter(Boolean).join(' · ')} /> },
    {
      key: 'best', header: t('Best score'), phone: 'second', sort: set => (set.best_score != null && set.max_score ? set.best_score / set.max_score : null),
      cell: set => set.submissions === 0
        ? <span className="text-[var(--muted-foreground)]">{t('Not submitted yet')}</span>
        : set.best_score !== null && set.max_score ? <ProgressCell value={set.best_score / set.max_score} label={`${set.best_score} / ${set.max_score}`} /> : t('Submitted {{count}} times', { count: set.submissions }),
    },
    { key: 'times', header: t('Times submitted'), align: 'right', hideBelow: 'lg', sort: set => set.submissions, cell: set => set.submissions || '—' },
    {
      key: 'go', header: '', align: 'right', phone: 'end',
      cell: set => set.unavailable
        ? <span className="text-[12px] text-muted-foreground">{t('No longer available')}</span>
        : <Link href={href(set)} className="inline-flex h-[30px] items-center whitespace-nowrap rounded-tag border border-border bg-card px-2.5 text-[13px] font-medium shadow-[var(--shadow-control)] hover:border-[var(--border-hover)]">{set.submissions > 0 ? t('Answer again') : t('Start')}</Link>,
    },
  ]
  return (
    <DataTable label={t('Practice sets')} storageKey="joined-sets" rows={sets} rowKey={set => set.id} rowTestId="joined-set" columns={columns}
      onSelect={set => { if (!set.unavailable) router.push(href(set)) }}
      note={<Link href="/practice-sets" className="dt-link">{t('Practice sets I wrote')}</Link>} />
  )
}

function PracticeStats({ courseId, workspace, revision }: { courseId: string; workspace?: string; revision: number }) {
  const { t } = useTranslation()
  const [week, setWeek] = useState<PracticeAnalytics | null>(null)
  const [month, setMonth] = useState<PracticeAnalytics | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([
      getPracticeAnalytics(courseId, 7, workspace),
      getPracticeAnalytics(courseId, 30, workspace),
    ])
      .then(([seven, thirty]) => {
        if (!active) return
        setWeek(seven)
        setMonth(thirty)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [courseId, workspace, revision])
  const tiles = useMemo(() => {
    const reviews = month?.totals.reviews ?? 0
    return [
      { label: 'Answered this week', value: week ? String(week.totals.reviews) : '—' },
      {
        label: 'Accuracy (30 days)',
        value: month ? (reviews ? `${Math.round(((month.correct_reviews ?? 0) / reviews) * 100)}%` : '—') : '—',
      },
      { label: 'Mistakes closed (30 days)', value: month ? String(month.resolved_mistakes ?? 0) : '—' },
      { label: 'Knowledge points mastered', value: month ? String(month.mastered_points ?? 0) : '—' },
    ]
  }, [week, month])
  return (
    <div className="space-y-5">
      <Readout className="lg:!grid-cols-4" cells={tiles.map(tile => ({ key: tile.label, label: t(tile.label), value: tile.value }))} />
      <PracticeInsights courseId={courseId} revision={revision} workspaceId={workspace} />
    </div>
  )
}
