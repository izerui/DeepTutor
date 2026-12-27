'use client'

import { useEffect, type MouseEvent } from 'react'
import Link from 'next/link'
import { FileText, Link2, MessagesSquare, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { scopedUrl } from '@/lib/workspace-scope'
import type { NoteSummary } from '@/lib/notes-api'
import { relativeTime, type NoteThreadView } from '../model/threads'

/**
 * The bar's side drawers: pages linking here, and the conversations held
 * on lines of this page. Both reuse what the page already loads.
 */
export default function NotePageDrawer({
  kind,
  pageTitle,
  backlinks,
  threads,
  blockText,
  onNavigate,
  onOpenThread,
  onClose,
}: {
  kind: 'backlinks' | 'discussions'
  pageTitle: string
  backlinks: NoteSummary[]
  threads: NoteThreadView[]
  blockText: (blockId: string) => string | null
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, id: string) => void
  onOpenThread: (sessionId: string) => void
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const title = pageTitle || t('Untitled')
  const open = threads.filter(thread => thread.state === 'running' || thread.state === 'unread').length
  return (
    <aside
      className="dt-note-drawer"
      role="dialog"
      aria-label={t(kind === 'backlinks' ? 'Backlinks' : 'Discussions')}
    >
      <header className="dt-note-drawer-head">
        {kind === 'backlinks' ? <Link2 size={18} /> : <MessagesSquare size={18} />}
        <div className="min-w-0 flex-1">
          <h2>{t(kind === 'backlinks' ? 'Backlinks' : 'Discussions')}</h2>
          <p>
            {kind === 'backlinks'
              ? t('{{n}} pages mention “{{page}}”', { n: backlinks.length, page: title })
              : t('{{n}} conversations on lines of this page · {{open}} with new replies', {
                  n: threads.length,
                  open,
                })}
          </p>
        </div>
        <button className="dt-note-icon-button" aria-label={t('Close')} onClick={onClose}>
          <X size={16} strokeWidth={1.7} />
        </button>
      </header>
      <div className="dt-note-drawer-body">
        {kind === 'backlinks' ? (
          backlinks.length ? (
            backlinks.map(page => (
              <Link
                key={page.id}
                className="dt-note-drawer-row"
                href={scopedUrl(`/co-writer/${page.id}`)}
                onClick={event => onNavigate(event, page.id)}
              >
                <span className="dt-note-drawer-icon" aria-hidden>
                  {page.icon || <FileText size={15} strokeWidth={1.6} />}
                </span>
                <span className="min-w-0 flex-1">
                  <strong>{page.title || t('Untitled')}</strong>
                  {page.preview && <span className="dt-note-drawer-sub">{page.preview}</span>}
                </span>
              </Link>
            ))
          ) : (
            <p className="dt-note-drawer-empty">
              {t('No page links here yet. Type [[ in another page to link to this one.')}
            </p>
          )
        ) : threads.length ? (
          [...threads]
            .sort((a, b) => b.updated_at - a.updated_at)
            .map(thread => {
              const line = blockText(thread.block_id)
              return (
                <button
                  key={thread.session_id}
                  className="dt-note-drawer-row"
                  onClick={() => {
                    onOpenThread(thread.session_id)
                    onClose()
                  }}
                >
                  <span className="dt-note-orb is-static" data-state={thread.state} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <strong>{thread.label}</strong>
                    <span className="dt-note-drawer-quote">
                      {line === null ? t('Deleted line') : thread.quote || line || t('Empty line')}
                    </span>
                    {thread.last_message && (
                      <span className="dt-note-drawer-sub">{thread.last_message}</span>
                    )}
                  </span>
                  <time>{relativeTime(thread.updated_at, i18n.language)}</time>
                </button>
              )
            })
        ) : (
          <p className="dt-note-drawer-empty">
            {t('No conversations on this page yet. Select a line and ask the tutor to start one.')}
          </p>
        )}
      </div>
    </aside>
  )
}
