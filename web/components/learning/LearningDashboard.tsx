'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { BookOpen, Plus } from 'lucide-react'

import { PageCustomizeButton } from '@/components/customization/PageCustomizeButton'
import { PageContainer, PageHeader, pageActionClass } from '@/components/layout/FeaturePage'
import { STUDY_WAYS } from '@/components/layout/nav-model'
import { useLearningIndex } from '@/hooks/useLearningIndex'
import { listCourses, type StudyCourse } from '@/lib/courses-api'
import { allLearningActivity } from '@/lib/learning-dashboard'
import { getHome, type JoinedItem } from '@/lib/tasks-api'
import { ListDetail } from '@/shared/ui/ListDetail'
import { LearningEmptyState, LearningErrorState, LearningSkeleton } from './LearningShell'
import { LearningDetail, LearningTable, learningRows } from './LearningTable'
import { LEARNING_SURFACES } from './surfaces'

/**
 * "My learning" (docs/design/prototype/learning.html): one table of everything
 * the learner has going — paths, books, material, videos and what they joined —
 * grouped by subject, with the chosen row's detail beside it. What is due today
 * lives on Today; each way of learning has its own tab.
 */
export function LearningDashboard() {
  const { t } = useTranslation()
  const { sources, failed, loading, practice, reload } = useLearningIndex()
  const [joined, setJoined] = useState<JoinedItem[]>([])
  const [subjects, setSubjects] = useState<StudyCourse[]>([])
  const [chosen, setChosen] = useState('')
  const [open, setOpen] = useState(false)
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
  const current = rows.find(row => row.key === chosen) ?? rows[0]
  const select = useCallback((key: string) => {
    setChosen(key)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])
  const summary: [label: string, value: number][] = [
    [t('In progress'), rows.length],
    [t('Due today'), practice?.due ?? 0],
    [t('Not right yet'), practice?.open_mistakes ?? 0],
  ]

  return (
    <ListDetail
      open={open}
      onClose={close}
      closeLabel={t('Close') as string}
      detailLabel={t('Details') as string}
      detail={!loading && current ? <LearningDetail row={current} /> : null}
    >
      <PageContainer>
        <PageHeader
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
        />
        {failed.length > 0 && (
          <LearningErrorState
            message={t('Some learning activity could not be loaded: {{sources}}.', {
              sources: LEARNING_SURFACES.filter(surface => surface.kind !== 'practice' && failed.includes(surface.kind))
                .map(surface => t(surface.title))
                .join(t('source list separator')),
            })}
            onRetry={reload}
          />
        )}
        {loading ? (
          <LearningSkeleton count={5} />
        ) : rows.length ? (
          <LearningTable rows={rows} selected={current?.key} onSelect={select} />
        ) : failed.length === 0 ? (
          <LearningEmptyState
            icon={<BookOpen size={20} strokeWidth={1.8} aria-hidden="true" />}
            title={t('Nothing in progress yet')}
            description={t('Name a goal and the tutor turns it into a path, or pick something ready-made from the learning market.')}
            action={
              <Link href="/start" prefetch={false} className={pageActionClass()}>
                {t('Start something new')}
              </Link>
            }
          />
        ) : null}
      </PageContainer>
    </ListDetail>
  )
}
