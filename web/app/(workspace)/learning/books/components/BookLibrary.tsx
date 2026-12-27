'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Plus, Share2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SourceBadge } from '@/components/common/SourceBadge'
import { itemTone } from '@/components/common/Marks'
import { pageActionClass } from '@/components/layout/FeaturePage'
import { ListPage, type ListFilter } from '@/components/layout/ListPage'
import { workspaceName } from '@/components/learning/LibraryWorkspace'
import { bookApi } from '@/lib/book-api'
import { bookRequestRef } from '@/lib/book-sharing'
import type { Book, BookStatus, Page } from '@/lib/book-types'
import { confirmAction } from '@/lib/confirm'
import { libraryItemKey } from '@/lib/learning-library'
import { bookRoute } from '@/lib/learning-routes'
import { provenanceGroupTitle, type ProvenanceKind } from '@/lib/provenance'
import { formatRelativeTime } from '@/lib/relative-time'
import { NameCell, ProgressCell, type Column } from '@/shared/ui/DataTable'
import { DetailHead, DetailSection } from '@/shared/ui/ListDetail'
import { MoreMenu } from '@/shared/ui/MoreMenu'

const STATUS: Record<BookStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]' },
  spine_ready: { label: 'Outline', className: 'bg-[var(--inset)] text-[var(--ink-tag)]' },
  compiling: { label: 'Compiling', className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]' },
  paused: { label: 'Paused', className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]' },
  ready: { label: 'Ready', className: 'bg-[var(--success-surface)] text-[var(--success-foreground)]' },
  error: { label: 'Error', className: 'bg-[color-mix(in_srgb,var(--destructive)_8%,var(--card))] text-[var(--destructive)]' },
  archived: { label: 'Archived', className: 'bg-[var(--muted)] text-[var(--muted-foreground)]' },
}

const keyOf = (book: Book) => libraryItemKey(book, bookRequestRef(book))
const sourceOf = (book: Book): ProvenanceKind => book.provenance?.kind ?? (book.group === 'public' ? 'shared' : 'own')
/** Opened, half read, finished — or still being written. */
function stageOf(book: Book): string {
  if (book.status !== 'ready') return 'writing'
  const percent = book.reading?.percent ?? 0
  return percent >= 100 ? 'done' : (book.reading?.visited_pages ?? 0) > 0 ? 'doing' : 'new'
}

export interface BookLibraryProps {
  books: Book[]
  loading: boolean
  error?: string | null
  onRetry?: () => void
  canCreate: boolean
  onNewBook: () => void
  onSelectBook: (id: string, workspaceId: string) => void
  onDeleteBook: (book: Book) => void
  onShareBook?: (book: Book) => void
}

/**
 * Every book (docs/design/prototype/learning.html, 「书」): one table, the
 * chosen book beside it with how far one has read, its quiz and its chapters.
 */
export default function BookLibrary({
  books,
  loading,
  error,
  onRetry,
  canCreate,
  onNewBook,
  onSelectBook,
  onDeleteBook,
  onShareBook,
}: BookLibraryProps) {
  const { t, i18n } = useTranslation()
  const open = (book: Book) => onSelectBook(bookRequestRef(book), book.content_workspace_id ?? '')
  // Most recently read first: the book one is in the middle of leads the list.
  const rows = useMemo(() => [...books].sort((a, b) => b.updated_at - a.updated_at), [books])
  const many = useMemo(() => new Set(books.map(book => book.content_workspace_id ?? '')).size > 1, [books])

  const columns = useMemo<Column<Book>[]>(
    () => [
      {
        key: 'name', header: t('Name'), sort: book => book.title,
        cell: book => (
          <NameCell
            title={
              <>
                {book.title || t('Untitled book')}
                {/* Only the states worth acting on: "Ready" on every row says nothing. */}
                {book.status !== 'ready' ? <span className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[12px] font-medium ${STATUS[book.status]?.className ?? ''}`}>{t(STATUS[book.status]?.label ?? 'Draft')}</span> : null}
              </>
            }
            detail={[book.provenance && book.provenance.kind !== 'own' ? book.provenance.name : '', book.description, many ? workspaceName(book, t) : ''].filter(Boolean).join(' · ')}
          />
        ),
      },
      {
        key: 'read', header: t('Read so far'), phone: 'second', sort: book => book.reading?.percent ?? 0,
        cell: book => <ProgressCell value={(book.reading?.percent ?? 0) / 100} />,
      },
      { key: 'chapters', header: t('Chapters'), align: 'right', hideBelow: 'lg', sort: book => book.chapter_count ?? 0, cell: book => book.chapter_count || '—' },
      {
        key: 'last', header: t('Last opened'), align: 'right', phone: 'end', className: 'whitespace-nowrap text-[13px] text-[var(--muted-foreground)]',
        sort: book => book.updated_at, cell: book => formatRelativeTime(book.updated_at, i18n.language) || '—',
      },
    ],
    [i18n.language, many, t]
  )
  const filters = useMemo<ListFilter<Book>[]>(() => {
    const kinds = [...new Set(books.map(sourceOf))]
    const workspaces = many ? [...new Set(books.map(book => workspaceName(book, t)))] : []
    return [
      {
        key: 'state', label: t('How far'), any: t('Whatever stage'),
        options: [
          { value: 'new', label: t('Not opened yet') },
          { value: 'doing', label: t('Reading') },
          { value: 'done', label: t('Finished') },
          { value: 'writing', label: t('Still being written') },
        ],
        test: (book, value) => stageOf(book) === value,
      },
      // Spec 2026-11-02 §3.1: by where each book comes from.
      { key: 'source', label: t('Source'), any: t('All sources'), options: kinds.length > 1 ? kinds.map(kind => ({ value: kind, label: provenanceGroupTitle(kind, t) })) : [], test: (book, value) => sourceOf(book) === value },
      { key: 'workspace', label: t('Workspace'), any: t('All workspaces'), options: workspaces.map(name => ({ value: name, label: name })), test: (book, value) => workspaceName(book, t) === value },
    ]
  }, [books, many, t])

  return (
    <ListPage<Book>
      title={t('Books')}
      action={
        canCreate ? (
          <button type="button" onClick={onNewBook} className={pageActionClass('primary')}>
            <Plus size={16} aria-hidden="true" />
            {t('New book')}
          </button>
        ) : null
      }
      error={error}
      onRetry={onRetry}
      loading={loading}
      label={t('Books')}
      storageKey="books"
      rowTestId="book-row"
      rows={rows}
      rowKey={keyOf}
      columns={columns}
      filters={filters}
      search={{ placeholder: t('Search books'), text: book => [book.title, book.description, book.provenance?.name] }}
      onOpen={open}
      detail={book => <BookDetail book={book} onOpen={() => open(book)} onDelete={onDeleteBook} onShare={onShareBook} />}
      empty={{
        icon: <BookOpen size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t('No books yet'),
        description: t('Create your first AI-generated book from a knowledge base, chat selections or simply a topic.'),
        action: canCreate ? (
          <button type="button" onClick={onNewBook} className={pageActionClass('primary')}>
            <Plus size={16} aria-hidden="true" />
            {t('New book')}
          </button>
        ) : undefined,
      }}
    />
  )
}

function BookDetail({ book, onOpen, onDelete, onShare }: { book: Book; onOpen: () => void; onDelete: (book: Book) => void; onShare?: (book: Book) => void }) {
  const { t } = useTranslation()
  const title = book.title || t('Untitled book')
  const percent = book.reading?.percent ?? 0
  const remove = async () => {
    if (await confirmAction(t('Delete “{{title}}”? This cannot be undone.', { title }), t('Delete book'))) onDelete(book)
  }
  return (
    <div data-testid="book-detail">
      <DetailHead title={title} meta={[t('Book'), book.provenance && book.provenance.kind !== 'own' ? t('By {{name}}', { name: book.provenance.name }) : '', t(STATUS[book.status]?.label ?? 'Draft')].filter(Boolean).join(' · ')}>
        <button type="button" onClick={onOpen} className={pageActionClass('primary')}>
          {/* Reading position is persisted, so the button can say what opening it will do. */}
          {book.status === 'draft' || book.status === 'spine_ready'
            ? t('Continue setup')
            : (book.reading?.visited_pages ?? 0) > 0
              ? t('Continue reading')
              : t('Start reading')}
        </button>
        <MoreMenu
          label={t('More actions')}
          items={[
            book.can_set_visibility && onShare && { key: 'share', label: t('Change who can read this book'), icon: <Share2 size={15} aria-hidden="true" />, onSelect: () => onShare(book) },
            book.can_delete !== false && { key: 'delete', label: t('Delete book'), icon: <Trash2 size={15} aria-hidden="true" />, danger: true, onSelect: () => void remove() },
          ]}
        />
      </DetailHead>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-soft)] px-5 py-3 text-[13px] text-[var(--muted-foreground)] empty:hidden">
        {book.visibility === 'public' ? <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium">{t('Public')}</span> : null}
        {book.provenance && book.provenance.kind !== 'own' ? <SourceBadge provenance={book.provenance} className="text-[12px]" /> : null}
      </div>
      <DetailSection title={t('Read so far')} note={`${percent}%`}>
        <div role="progressbar" aria-label={t('Reading progress of {{title}}', { title })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
          <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
          {t('{{done}} of {{total}} pages opened', { done: book.reading?.visited_pages ?? 0, total: book.reading?.total_pages ?? book.page_count ?? 0 })}
        </p>
      </DetailSection>
      <BookChapters key={keyOf(book)} book={book} />
      <DetailSection title={t('About it')}>
        <div className="flex gap-3.5">
          <BookCover title={title} colorKey={`book:${book.id}`} />
          <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">{book.description || t('No description yet. Open the book to view its outline.')}</p>
        </div>
      </DetailSection>
    </div>
  )
}

/** A small cover in the book's own colour. */
function BookCover({ title, colorKey }: { title: string; colorKey: string }) {
  return (
    <div
      data-testid="book-cover"
      aria-hidden
      className="relative h-[108px] w-[80px] shrink-0 overflow-hidden rounded-xs"
      style={{ background: `color-mix(in srgb, ${itemTone(colorKey)} 16%, var(--card))`, color: `color-mix(in srgb, ${itemTone(colorKey)} 45%, var(--foreground))` }}
    >
      <span className="absolute inset-y-0 left-0 w-1.5 bg-[color-mix(in_srgb,currentColor_12%,transparent)]" />
      <p className="line-clamp-4 py-3 pl-4 pr-2 text-[12px] font-semibold leading-snug">{title}</p>
    </div>
  )
}

type QuizMark = 'right' | 'wrong' | 'answered' | 'todo'

/** Its chapters, each a way in, and the reading chapter's quiz with a mark per question. */
function BookChapters({ book }: { book: Book }) {
  const { t } = useTranslation()
  const [marks, setMarks] = useState<QuizMark[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const pageId = book.reading?.current_page_id ?? ''
  useEffect(() => {
    let alive = true
    bookApi
      .get(bookRequestRef(book), { workspaceId: book.content_workspace_id ?? undefined })
      .then(detail => {
        if (alive) setPages((detail.pages ?? []).filter(item => item.title))
        const page = (detail.pages ?? []).find(item => item.id === pageId)
        const attempts = detail.progress?.quiz_attempts ?? []
        const next: QuizMark[] = []
        for (const block of page?.blocks ?? []) {
          if (block.type !== 'quiz' || block.status === 'hidden') continue
          const questions = (block.payload?.questions as Array<{ question_id?: string }> | undefined) ?? []
          questions.forEach((question, index) => {
            const id = question.question_id || `${block.id}:${index + 1}`
            const last = attempts.filter(item => item.page_id === pageId && item.question_id === id).at(-1)
            next.push(!last ? 'todo' : last.is_correct === true ? 'right' : last.is_correct === false ? 'wrong' : 'answered')
          })
        }
        // No quiz in this chapter: leave the (empty) state alone rather than re-render.
        if (alive) setMarks(prev => (next.length === 0 && prev.length === 0 ? prev : next))
      })
      .catch(() => alive && setMarks(prev => (prev.length === 0 ? prev : [])))
    return () => {
      alive = false
    }
  }, [book, pageId])
  const tone: Record<QuizMark, string> = {
    right: 'bg-[var(--success-surface)] text-[var(--success-foreground)]',
    wrong: 'bg-[color-mix(in_srgb,var(--destructive)_12%,var(--card))] text-[var(--destructive)]',
    answered: 'bg-[var(--muted)] text-[var(--muted-foreground)]',
    todo: 'border border-dashed border-[var(--border-hover)]',
  }
  return (
    <>
      {marks.length > 0 ? (
        <DetailSection title={t("This chapter's quiz")}>
          <ul aria-label={t("This chapter's quiz")} className="flex flex-wrap gap-1.5">
            {marks.map((mark, index) => (
              <li key={index} title={mark === 'todo' ? t('Not answered yet') : undefined}
                className={`grid h-7 min-w-[34px] place-items-center rounded-tag px-2 text-[12px] font-medium ${tone[mark]}`}>
                {mark === 'right' ? t('Right') : mark === 'wrong' ? t('Wrong') : ''}
              </li>
            ))}
          </ul>
          {marks.includes('wrong') && (
            <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">{t('Wrong answers went to your mistakes in Practice.')}</p>
          )}
        </DetailSection>
      ) : null}
      {pages.length > 0 ? (
        <DetailSection title={t('Chapters')} note={pages.length}>
          <ol className="space-y-0.5">
            {pages.map(page => (
              <li key={page.id}>
                <Link href={bookRoute(bookRequestRef(book), page.id, book.content_workspace_id ?? '')} aria-current={page.id === pageId ? 'true' : undefined}
                  className="-mx-2 flex items-center gap-2.5 rounded-sm px-2 py-1.5 text-[13px] hover:bg-[var(--surface-hover)] aria-[current]:font-medium aria-[current]:text-[var(--primary)]">
                  <span className="min-w-0 flex-1 truncate">{page.title}</span>
                  {page.status !== 'ready' && page.status !== 'partial' ? <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">{t('Still being written')}</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </DetailSection>
      ) : null}
    </>
  )
}
