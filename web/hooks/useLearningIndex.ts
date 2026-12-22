'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiFetch, apiUrl } from '@/lib/api'
import { scopedUrl } from '@/lib/workspace-scope'
import { getPracticeSummary, type PracticeSummary } from '@/lib/practice-api'
import type { LearningKind, LearningSources } from '@/lib/learning-dashboard'

const EMPTY: LearningSources = { books: [], mastery: [], reading: [], watching: [] }
const ALL_KINDS: LearningKind[] = ['books', 'mastery', 'reading', 'watching']

export interface LearningIndex {
  sources: LearningSources
  /** Kinds that could not be loaded on the last refresh. */
  failed: LearningKind[]
  loading: boolean
  /** Practice across every workspace; null until known. */
  practice: PracticeSummary | null
  reload: () => void
}

/**
 * Everything the learner has in progress, across workspaces: books, mastery
 * paths, reading collections and watching sessions from the learning index,
 * plus practice due. The study desk and "My learning" read the same index so
 * "where you left off" is one answer on both. Refreshes on focus and every
 * 30s while visible; a failed refresh keeps what was already shown.
 */
export function useLearningIndex(): LearningIndex {
  const [sources, setSources] = useState<LearningSources>(EMPTY)
  const [failed, setFailed] = useState<LearningKind[]>([])
  const [loading, setLoading] = useState(true)
  const [practice, setPractice] = useState<PracticeSummary | null>(null)
  const [generation, setGeneration] = useState(0)
  const reload = useCallback(() => setGeneration(value => value + 1), [])

  useEffect(() => {
    let alive = true
    let busy = false
    const refresh = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      let failures: LearningKind[] = []
      let result = EMPTY
      try {
        const response = await apiFetch(apiUrl(scopedUrl('/api/dashboard/learning-index', '')), {
          signal: AbortSignal.timeout(20000),
        })
        if (!response.ok) throw new Error('Learning index unavailable')
        const payload = (await response.json()) as { sources: LearningSources; failed: LearningKind[] }
        result = payload.sources
        failures = payload.failed
      } catch {
        failures = ALL_KINDS
      }
      const summary = await getPracticeSummary('', '*').catch(() => null)
      if (alive) {
        if (summary !== null) setPractice(summary)
        setSources(previous => {
          const keep = (kind: LearningKind) =>
            failures.includes(kind) && !result[kind].length ? previous[kind] : result[kind]
          return {
            books: keep('books') as LearningSources['books'],
            mastery: keep('mastery') as LearningSources['mastery'],
            reading: keep('reading') as LearningSources['reading'],
            watching: keep('watching') as LearningSources['watching'],
          }
        })
        setFailed(failures)
        setLoading(false)
      }
      busy = false
    }
    void refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 30_000)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [generation])

  return { sources, failed, loading, practice, reload }
}
