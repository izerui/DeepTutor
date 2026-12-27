'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { BookOpen, Plus } from 'lucide-react'

import { PageCustomizeButton } from '@/components/customization/PageCustomizeButton'
import { pageActionClass } from '@/components/layout/FeaturePage'
import { ListPage, type ListFilter } from '@/components/layout/ListPage'
import { STUDY_WAYS } from '@/components/layout/nav-model'
import { useLearningIndex } from '@/hooks/useLearningIndex'
import { listCourses, type StudyCourse } from '@/lib/courses-api'
import { allLearningActivity } from '@/lib/learning-dashboard'
import { getHome, type JoinedItem } from '@/lib/tasks-api'
import { navigateTask } from '@/lib/workspace-scope'
import { LearningDetail, learningColumns, learningRows, learningStage, learningText, studyRoute, subjectGroup, type LearningRow } from './LearningTable'
import { LEARNING_SURFACES } from './surfaces'

/**
 * "My learning" (docs/design/prototype/learning.html): one table of everything
 * the learner has going — paths, books, material, videos and what they joined —
 * grouped by subject, with the chosen row's detail beside it. What is due today
 * lives on Today; each way of learning has its own tab, in the same shape.
 */
export function LearningDashboard() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const { sources, failed, loading, practice, reload } = useLearningIndex()
  const [joined, setJoined] = useState<JoinedItem[]>([])
  const [subjects, setSubjects] = useState<StudyCourse[]>([])
  useEffect(() => {
    let alive = true
    getHome()
      .then(home => alive && setJoined(home.joined ?? []))
      .catch(() => alive && setJoined([]))
    // Without the subjects the list still stands; it is just not grouped.
    listCourses()
      .then(next => alive && setSubjects(next))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const rows = useMemo(
    () => learningRows(allLearningActivity(sources), sources.mastery, joined, subjects, t),
    [sources, joined, subjects, t]
  )
  const summary: [label: string, value: number][] = [
    [t('In progress'), rows.length],
    [t('Due today'), practice?.due ?? 0],
    [t('Not right yet'), practice?.open_mistakes ?? 0],
  ]

  const filters = useMemo<ListFilter<LearningRow>[]>(() => {
    const names = new Map(rows.flatMap(row => (row.subject ? [[row.subject.id, row.subject.name] as const] : [])))
    return [
      { key: 'subject', label: t('Subject'), any: t('All subjects'), options: [...names].map(([value, label]) => ({ value, label })), test: (row, value) => row.subject?.id === value },
      {
        key: 'state', label: t('How far'), any: t('Whatever stage'),
        options: [
          { value: 'new', label: t('Not started') },
          { value: 'doing', label: t('In progress') },
          { value: 'done', label: t('Finished') },
          { value: 'due', label: t('Has reviews due') },
        ],
        test: (row, value) => learningStage(row) === value || (value === 'due' && Boolean(row.topic?.map.due_reviews)),
      },
    ]
  }, [rows, t])
  const columns = useMemo(() => learningColumns(t, i18n.language), [i18n.language, t])
  const group = useMemo(() => subjectGroup(rows, t), [rows, t])

  return (
    <ListPage
      title={t('My learning')}
      meta={
        loading ? null : (
          <span className="flex flex-wrap gap-x-4 text-[13px] text-[var(--muted-foreground)]">
            {summary.filter(([, value], index) => !index || value).map(([label, value]) => (
              <span key={label}>{label} <b className="font-semibold text-[var(--foreground)]">{value}</b></span>
            ))}
          </span>
        )
      }
      action={
        <>
          <PageCustomizeButton page="learning" compact learningKinds={[...STUDY_WAYS]} />
          <Link href="/market" prefetch={false} className={pageActionClass('secondary')}>
            {t('Find something to learn')}
          </Link>
          <Link href="/learning/mastery?create=1" prefetch={false} className={pageActionClass('primary')}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('Start something new')}
          </Link>
        </>
      }
      error={
        failed.length > 0
          ? t('Some learning activity could not be loaded: {{sources}}.', {
              sources: LEARNING_SURFACES.filter(surface => surface.kind !== 'practice' && failed.includes(surface.kind))
                .map(surface => t(surface.title))
                .join(t('source list separator')),
            })
          : null
      }
      onRetry={reload}
      loading={loading}
      label={t('My learning')}
      storageKey="learning"
      rowTestId="learning-row"
      rows={rows}
      rowKey={row => row.key}
      columns={columns}
      group={group}
      filters={filters}
      search={{ placeholder: t('Search names or knowledge points'), text: learningText }}
      onOpen={row => navigateTask(studyRoute(row), router.push)}
      detail={row => <LearningDetail row={row} />}
      empty={{
        icon: <BookOpen size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t('Nothing in progress yet'),
        description: t('Name a goal and the tutor turns it into a path, or pick something ready-made from the learning market.'),
        action: (
          <Link href="/start" prefetch={false} className={pageActionClass()}>
            {t('Start something new')}
          </Link>
        ),
      }}
    />
  )
}
