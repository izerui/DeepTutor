import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import NotePageTree from '@/features/notes/components/NotePageTree'
import NotePageDrawer from '@/features/notes/components/NotePageDrawer'
import PendingReviews from '@/features/notes/components/NotePendingReviews'
import NotebookRecordDetail, { recordSource } from '@/components/notebook/NotebookRecordDetail'
import { filterPageTree } from '@/features/notes/model/page-tree'
import type { NoteSummary, NoteSuggestion } from '@/lib/notes-api'
import type { NoteThreadView } from '@/features/notes/model/threads'
import type { NotebookRecordItem } from '@/lib/notebook-api'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      key.replace(/\{\{(\w+)\}\}/g, (_, name) => String(vars?.[name] ?? '')),
    i18n: { language: 'en' },
  }),
}))
vi.mock('next/dynamic', () => ({ default: () => () => null }))
vi.mock('@/features/notes/components/NoteSuggestionContent', () => ({
  default: ({ markdown }: { markdown: string }) => <p>{markdown}</p>,
}))
vi.mock('@/lib/notifications', () => ({ notify: vi.fn() }))

const page = (id: string, title: string, parent_id: string | null = null, pinned = false) =>
  ({ id, title, parent_id, pinned, icon: '', revision: 1, preview: '', updated_at: 1 }) as unknown as NoteSummary
const pages = [
  page('calc', 'Calculus'),
  page('ch2', 'Chapter 2 Derivatives', 'calc', true),
  page('ch3', 'Chapter 3 Mean value', 'calc'),
  page('eng', 'English'),
]

it('keeps title matches and the pages above them when searching', () => {
  expect(filterPageTree(pages, 'deriv')).toEqual(new Set(['ch2', 'calc']))
  expect(filterPageTree(pages, '  ')).toEqual(new Set(pages.map(p => p.id)))
  expect(filterPageTree(pages, 'zzz')).toEqual(new Set())
})

it('filters the tree by title, shows an empty state and clears it', () => {
  render(
    <NotePageTree pages={pages} currentId="ch2" busy={false} onNavigate={vi.fn()} onCreate={vi.fn()} />
  )
  const search = screen.getByRole('searchbox', { name: 'Search pages' })
  fireEvent.change(search, { target: { value: 'mean' } })
  const tree = screen.getByRole('region', { name: 'All pages' })
  expect(within(tree).getByRole('link', { name: 'Chapter 3 Mean value' })).toBeVisible()
  expect(within(tree).getByRole('link', { name: 'Calculus' })).toBeVisible()
  expect(within(tree).queryByRole('link', { name: 'English' })).toBeNull()
  fireEvent.change(search, { target: { value: 'nothing here' } })
  expect(screen.getByText('No pages match “nothing here”.')).toBeVisible()
  fireEvent.click(within(tree).getByRole('button', { name: 'Clear search' }))
  expect(within(tree).getByRole('link', { name: 'English' })).toBeVisible()
})

it('lists pinned pages in their own group and pins from the tree', () => {
  const onPin = vi.fn()
  render(
    <NotePageTree
      pages={pages}
      currentId="ch2"
      busy={false}
      onNavigate={vi.fn()}
      onCreate={vi.fn()}
      onPin={onPin}
    />
  )
  const pinned = screen.getByRole('region', { name: 'Pinned pages' })
  expect(within(pinned).getByRole('link', { name: 'Chapter 2 Derivatives' })).toBeVisible()
  expect(within(pinned).queryByRole('link', { name: 'English' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Pin English to top' }))
  expect(onPin).toHaveBeenCalledWith(expect.objectContaining({ id: 'eng' }))
})

it('imports a Word file from the top of the tree', () => {
  const onImport = vi.fn()
  render(
    <NotePageTree
      pages={pages}
      currentId="ch2"
      busy={false}
      onNavigate={vi.fn()}
      onCreate={vi.fn()}
      onImport={onImport}
      favorites={<section aria-label="Favorites">favorites</section>}
    />
  )
  expect(screen.getByRole('button', { name: 'Import Word' })).toBeEnabled()
  const file = new File(['x'], 'lecture.docx')
  fireEvent.change(screen.getByTestId('note-tree-import'), { target: { files: [file] } })
  expect(onImport).toHaveBeenCalledWith(file)
  expect(screen.getByRole('region', { name: 'Favorites' })).toBeVisible()
})

const thread = {
  session_id: 's1',
  block_id: 'b1',
  quote: '',
  origin: 'ask',
  created_at: 1,
  updated_at: 2,
  title: 'Why multiply y′',
  status: 'completed',
  message_count: 2,
  last_message: 'Because y depends on x.',
  state: 'unread',
  label: 'Why multiply y′',
} as NoteThreadView

it('opens a discussion from the drawer and lists backlinks', () => {
  const onOpenThread = vi.fn()
  const onClose = vi.fn()
  const { rerender } = render(
    <NotePageDrawer
      kind="discussions"
      pageTitle="Chapter 2"
      backlinks={[]}
      threads={[thread]}
      blockText={() => 'Implicit differentiation'}
      onNavigate={vi.fn()}
      onOpenThread={onOpenThread}
      onClose={onClose}
    />
  )
  expect(screen.getByText('Implicit differentiation')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Why multiply/ }))
  expect(onOpenThread).toHaveBeenCalledWith('s1')
  expect(onClose).toHaveBeenCalled()
  rerender(
    <NotePageDrawer
      kind="backlinks"
      pageTitle="Chapter 2"
      backlinks={[page('plan', 'December plan')]}
      threads={[]}
      blockText={() => null}
      onNavigate={vi.fn()}
      onOpenThread={vi.fn()}
      onClose={vi.fn()}
    />
  )
  expect(screen.getByRole('link', { name: /December plan/ })).toHaveAttribute(
    'href',
    expect.stringContaining('/co-writer/plan')
  )
})

const suggestion = (id: string, block_id: string): NoteSuggestion => ({
  id,
  operation: 'insert',
  block_id,
  markdown: `Example ${id}`,
  explanation: '',
  original: null,
  blocks: null,
  status: 'pending',
})

it('reviews pending suggestions from the tutor panel', () => {
  const onReview = vi.fn()
  const onJump = vi.fn()
  render(
    <PendingReviews
      suggestions={[suggestion('a', 'b1'), suggestion('b', 'gone')]}
      busy={false}
      blockText={id => (id === 'gone' ? null : 'line')}
      onReview={onReview}
      onJump={onJump}
    />
  )
  const [first, second] = screen.getAllByRole('article')
  fireEvent.click(within(first).getByRole('button', { name: 'Accept' }))
  expect(onReview).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), true)
  fireEvent.click(within(first).getByRole('button', { name: 'Show on page' }))
  expect(onJump).toHaveBeenCalledWith('b1')
  // The line it was anchored to is gone: it can only be dismissed.
  expect(within(second).getByRole('button', { name: 'Accept' })).toBeDisabled()
  fireEvent.click(within(second).getByRole('button', { name: 'Dismiss suggestion' }))
  expect(onReview).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }), false)
})

const record: NotebookRecordItem = {
  id: 'r1',
  type: 'chat',
  title: 'Implicit differentiation',
  summary: 'Chain rule',
  user_query: 'How does dy/dx come out?',
  output: 'Body text',
  metadata: { session_id: 'sess 1' },
  created_at: 1_700_000_000,
}

it('edits a record title and summary beside the list; the body stays read-only', async () => {
  const onEdit = vi.fn().mockResolvedValue(undefined)
  render(<NotebookRecordDetail record={record} badge="Chat" onEdit={onEdit} onDelete={vi.fn()} />)
  const save = screen.getByRole('button', { name: 'Save title and summary' })
  expect(save).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Summary (editable)'), { target: { value: 'New summary' } })
  await act(async () => {
    fireEvent.click(save)
  })
  expect(onEdit).toHaveBeenCalledWith('r1', { summary: 'New summary' })
  expect(screen.getByText('Read-only')).toBeVisible()
  expect(screen.getByRole('link', { name: 'How does dy/dx come out?' })).toHaveAttribute(
    'href',
    expect.stringContaining('/chat/sess%201')
  )
})

it('finds where a record came from', () => {
  expect(recordSource(record)).toEqual({ href: '/chat/sess%201', external: false })
  expect(
    recordSource({ ...record, type: 'reading', metadata: { source_url: 'https://example.com/a' } })
  ).toEqual({ href: 'https://example.com/a', external: true })
  expect(recordSource({ ...record, type: 'reading', metadata: { url: '//evil' } })).toBeNull()
})
