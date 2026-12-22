'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'

import CoursesShelf from '@/components/courses/CoursesShelf'
import { DeskSection } from '@/components/home/DeskSections'
import { pageActionClass, pageGridClass } from '@/components/layout/FeaturePage'
import { MasteryMapSection } from '@/components/learning/MasteryMapSection'
import { useLearningIndex } from '@/hooks/useLearningIndex'
import { learningSurfaceStats, recentLearningActivity } from '@/lib/learning-dashboard'
import { getHome, type JoinedItem } from '@/lib/tasks-api'
import { LearningCard } from './LearningCard'
import { LearningEmptyState, LearningErrorState, LearningShell, LearningSkeleton } from './LearningShell'
import { JoinedSection, PublishedSection } from './MyLearningSections'
import { LEARNING_SURFACES, learningSurface } from './surfaces'

/**
 * "My learning" (docs/design/spec/navigation-and-layout.md §5 B): everything
 * the learner has going and how far they are — what is in progress across
 * every way of learning, what they joined, their subjects, their mastery map,
 * and what they published. What is *due today* lives on the study desk, and
 * the ways to learn live in the rail; neither is repeated here.
 */
export function LearningDashboard() {
  const { t } = useTranslation()
  const { sources, failed, loading, practice, reload } = useLearningIndex()
  const [joined, setJoined] = useState<JoinedItem[]>([])
  useEffect(() => {
    let alive = true
    getHome()
      .then(home => alive && setJoined(home.joined ?? []))
      .catch(() => alive && setJoined([]))
    return () => {
      alive = false
    }
  }, [])

  const recent = recentLearningActivity(sources)
  const stats = learningSurfaceStats(sources)
  const inProgress = stats.books.count + stats.mastery.count + stats.reading.count + stats.watching.count
  const summary = [
    t('{{count}} in progress', { count: inProgress }),
    practice?.due ? t('{{count}} reviews due', { count: practice.due }) : null,
    practice?.open_mistakes ? t('{{count}} questions still wrong', { count: practice.open_mistakes }) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <LearningShell
      title={t('My learning')}
      subtitle={loading ? t('Everything you are learning and how far you are') : summary}
      action={
        <Link href="/market" prefetch={false} className={pageActionClass('secondary')}>
          {t('Find something to learn')}
        </Link>
      }
    >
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
      <div className="space-y-12">
        <DeskSection id="learning-recent" title={t('In progress')}>
          {loading ? (
            <LearningSkeleton count={4} />
          ) : recent.length ? (
            <div className={pageGridClass(2)}>
              {recent.map(item => {
                const surface = learningSurface(item.kind)
                return (
                  <LearningCard
                    key={item.key}
                    href={item.href}
                    title={item.title}
                    updatedAt={item.updatedAt}
                    progress={item.progress}
                    subtitle={<>{t(surface.title)}{item.workspaceName ? ` · ${item.workspaceName}` : ''}</>}
                    icon={<surface.icon size={19} />}
                  />
                )
              })}
            </div>
          ) : failed.length === 0 ? (
            <LearningEmptyState
              title={t('Nothing in progress yet')}
              description={t('Start from the study desk, or join something from the learning market.')}
              action={
                <Link href="/start" prefetch={false} className={pageActionClass()}>
                  {t('Go to the study desk')}
                </Link>
              }
            />
          ) : null}
        </DeskSection>
        <JoinedSection items={joined} />
        <CoursesShelf variant="section" />
        <MasteryMapSection
          topics={sources.mastery.filter(topic => topic.metadata.status !== 'archived')}
          state={loading ? 'loading' : failed.includes('mastery') && sources.mastery.length === 0 ? 'error' : 'ready'}
          onRetry={reload}
        />
        <PublishedSection />
      </div>
    </LearningShell>
  )
}
