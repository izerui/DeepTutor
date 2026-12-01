'use client'

import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { scopedUrl } from '@/lib/workspace-scope'
import { ChevronRight, FileText, FileUp, Loader2, Pin, PinOff, Plus, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Tooltip from '@/shared/ui/Tooltip'
import type { NoteSummary } from '@/lib/notes-api'
import { filterPageTree } from '../model/page-tree'

export default function NotePageTree({
  pages,
  currentId,
  busy,
  embedded = false,
  importing = false,
  onNavigate,
  onCreate,
  onImport,
  onPin,
  favorites,
}: {
  pages: NoteSummary[]
  currentId: string
  busy: boolean
  embedded?: boolean
  importing?: boolean
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, id: string) => void
  onClose?: () => void
  onCreate: (parentId: string | null) => void
  /** Imports a Word file as a new page; absent where import is not offered. */
  onImport?: (file: File) => void
  /** Pins a page to the top of the tree, or unpins it. */
  onPin?: (page: NoteSummary) => void
  /** The favorites group drawn under the pages. */
  favorites?: ReactNode
}) {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [query, setQuery] = useState('')
  const importInput = useRef<HTMLInputElement>(null)
  const needle = query.trim()
  // While searching, only matches and the pages leading to them are drawn,
  // and every branch on the way is open.
  const shownIds = useMemo(() => (needle ? filterPageTree(pages, needle) : null), [pages, needle])
  const pinned = pages.filter(
    p => p.pinned && (!needle || (p.title || '').toLocaleLowerCase().includes(needle.toLocaleLowerCase()))
  )
  const pinButton = (page: NoteSummary, title: string) =>
    onPin ? (
      <Tooltip label={t(page.pinned ? 'Unpin' : 'Pin to top')}>
        <button
          className="dt-note-tree-add"
          aria-label={t(page.pinned ? 'Unpin {{page}}' : 'Pin {{page}} to top', { page: title })}
          disabled={busy}
          onClick={() => onPin(page)}
        >
          {page.pinned ? <PinOff size={13} /> : <Pin size={13} />}
        </button>
      </Tooltip>
    ) : null
  const pageLink = (page: NoteSummary, title: string) => (
    <Link
      href={scopedUrl(`/co-writer/${page.id}`)}
      onClick={event => onNavigate(event, page.id)}
      aria-current={page.id === currentId ? 'page' : undefined}
    >
      <span className="dt-note-tree-icon" aria-hidden>
        {page.icon || <FileText size={15} strokeWidth={1.6} />}
      </span>
      <span className="truncate">{title}</span>
    </Link>
  )
  const rows = (parent: string | null, depth: number, ancestors = new Set<string>()): React.ReactNode => {
    const children = pages
      .filter(p => p.parent_id === parent && !ancestors.has(p.id))
      .filter(p => !shownIds || shownIds.has(p.id))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    if (!children.length) return null
    return (
      <ul className={parent ? 'dt-note-tree-children' : 'dt-note-tree-roots'}>
        {children.map(page => {
          const title = page.title || t('Untitled')
          const hasChildren = pages.some(
            p => p.parent_id === page.id && (!shownIds || shownIds.has(p.id))
          )
          const expanded = Boolean(shownIds) || !collapsed.has(page.id)
          return (
            <li key={page.id}>
              <div
                className={`dt-note-tree-row ${page.id === currentId ? 'is-current' : ''}`}
                style={{ paddingLeft: depth * 14 }}
              >
                {hasChildren ? (
                  <button
                    className="dt-note-tree-toggle"
                    aria-label={t(expanded ? 'Collapse {{page}}' : 'Expand {{page}}', { page: title })}
                    aria-expanded={expanded}
                    disabled={Boolean(shownIds)}
                    onClick={() =>
                      setCollapsed(previous => {
                        const next = new Set(previous)
                        if (expanded) next.add(page.id)
                        else next.delete(page.id)
                        return next
                      })
                    }
                  >
                    <ChevronRight size={13} className={expanded ? 'rotate-90' : ''} />
                  </button>
                ) : (
                  <span className="dt-note-tree-toggle" />
                )}
                {pageLink(page, title)}
                {pinButton(page, title)}
                <Tooltip label={t('Add a page inside')}>
                  <button
                    className="dt-note-tree-add"
                    aria-label={t('Add a page inside {{page}}', { page: title })}
                    disabled={busy}
                    onClick={() => onCreate(page.id)}
                  >
                    <Plus size={14} />
                  </button>
                </Tooltip>
              </div>
              {expanded && rows(page.id, depth + 1, new Set([...ancestors, page.id]))}
            </li>
          )
        })}
      </ul>
    )
  }
  const roots = rows(null, 0)
  return (
    <nav id="note-page-tree" className="dt-note-page-tree" aria-label={t('Page tree')}>
      <label className="dt-note-tree-search">
        <Search size={14} strokeWidth={1.8} aria-hidden />
        <input
          type="search"
          value={query}
          placeholder={t('Search pages')}
          aria-label={t('Search pages')}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') setQuery('')
          }}
        />
        {query && (
          <button type="button" aria-label={t('Clear search')} onClick={() => setQuery('')}>
            <X size={13} />
          </button>
        )}
      </label>
      <div className="dt-note-tree-actions">
        <button className="dt-note-tree-new" disabled={busy} onClick={() => onCreate(null)}>
          <Plus size={15} strokeWidth={2} />
          {t('New page')}
        </button>
        {onImport && (
          <>
            <input
              ref={importInput}
              type="file"
              hidden
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              data-testid="note-tree-import"
              onChange={event => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) onImport(file)
              }}
            />
            <button
              className="dt-note-tree-import"
              disabled={busy || importing}
              onClick={() => importInput.current?.click()}
            >
              {importing ? <Loader2 size={14} className="animate-spin" /> : <FileUp size={14} strokeWidth={1.8} />}
              {t('Import Word')}
            </button>
          </>
        )}
      </div>
      <div className="dt-note-tree-scroll">
        {pinned.length > 0 && (
          <section aria-label={t('Pinned pages')}>
            <h2 className="dt-note-tree-group">
              <Pin size={12} aria-hidden />
              {t('Pinned pages')}
            </h2>
            <ul>
              {pinned.map(page => {
                const title = page.title || t('Untitled')
                return (
                  <li key={page.id}>
                    <div className={`dt-note-tree-row ${page.id === currentId ? 'is-current' : ''}`}>
                      <span className="dt-note-tree-toggle" />
                      {pageLink(page, title)}
                      {pinButton(page, title)}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <section aria-label={t('All pages')}>
          <h2 className="dt-note-tree-group">
            {embedded ? (
              t('All pages')
            ) : (
              <Link href={scopedUrl('/co-writer')}>{t('All pages')}</Link>
            )}
          </h2>
          {roots ??
            (needle ? (
              <div className="dt-note-tree-none">
                <p>{t('No pages match “{{query}}”.', { query: needle })}</p>
                <button type="button" onClick={() => setQuery('')}>
                  {t('Clear search')}
                </button>
              </div>
            ) : null)}
        </section>
        {favorites}
      </div>
    </nav>
  )
}
