'use client'

import { Check, Clock, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { NoteSuggestion } from '@/lib/notes-api'
import NoteSuggestionContent from './NoteSuggestionContent'
import { researchOutline } from '../model/research'

/** The page's suggestions awaiting review, as cards beside the conversation.
 *  They are the same suggestions the page shows inline; deciding here or
 *  there settles both. */
export default function PendingReviews({
  suggestions,
  busy,
  blockText,
  onReview,
  onJump,
}: {
  suggestions: NoteSuggestion[]
  busy: boolean
  blockText: (blockId: string) => string | null
  onReview: (suggestion: NoteSuggestion, accept: boolean) => void
  onJump?: (blockId: string) => void
}) {
  const { t } = useTranslation()
  return (
    <section className="dt-note-pending" aria-label={t('Pending review')}>
      {suggestions.map(s => {
        const line = s.block_id ? blockText(s.block_id) : ''
        const missing = !!s.block_id && line === null
        const research = Boolean(researchOutline(s))
        return (
          <article key={s.id} className="dt-note-pending-card">
            <header>
              <span className="dt-note-pending-tag">
                <Clock size={12} strokeWidth={2} />
                {t('Pending review')}
              </span>
              <span className="dt-note-pending-hint">{t('Written into the page only after you accept')}</span>
            </header>
            <div className="dt-note-pending-body">
              {s.operation === 'delete' ? (
                <p>{t('Accept to remove the highlighted block.')}</p>
              ) : (
                <NoteSuggestionContent blocks={s.blocks} markdown={s.markdown} />
              )}
            </div>
            <footer>
              {!research && (
                <button
                  className="dt-note-pending-accept"
                  disabled={busy || missing}
                  onClick={() => onReview(s, true)}
                >
                  <Check size={14} />
                  {t(s.operation === 'comment' ? 'Resolve' : 'Accept')}
                </button>
              )}
              <button disabled={busy} onClick={() => onReview(s, false)}>
                <X size={14} />
                {t('Dismiss suggestion')}
              </button>
              {onJump && s.block_id && !missing && (
                <button className="is-quiet" onClick={() => onJump(s.block_id)}>
                  {t('Show on page')}
                </button>
              )}
            </footer>
          </article>
        )
      })}
    </section>
  )
}
