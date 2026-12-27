import React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import BookLibrary from '@/app/(workspace)/learning/books/components/BookLibrary'

beforeEach(() => {
  bookApi.get.mockReset()
  bookApi.get.mockResolvedValue({ pages: [], progress: { quiz_attempts: [] } })
})

const { bookApi } = vi.hoisted(() => ({ bookApi: { get: vi.fn() } }))
vi.mock('@/lib/book-api', async () => ({ ...(await vi.importActual<typeof import('@/lib/book-api')>('@/lib/book-api')), bookApi }))
vi.mock('@/hooks/useAuthStatus', () => ({ useAuthStatus: () => ({ isAdmin: false }) }))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}))

// Prototype learning.html 「书」: "New book" in the title row; an empty shelf invites the first one.
it('offers New book in the title row, and in the empty shelf', async () => {
  const onNewBook = vi.fn()
  render(<BookLibrary books={[]} loading={false} error={null} onRetry={vi.fn()} canCreate onNewBook={onNewBook} onSelectBook={vi.fn()} onDeleteBook={vi.fn()} />)
  const buttons = screen.getAllByRole('button', { name: /New book/ })
  expect(buttons[0].closest('[data-page-actions]')).not.toBeNull()
  expect(screen.getByText('No books yet')).toBeTruthy()
  fireEvent.click(buttons[1])
  expect(onNewBook).toHaveBeenCalledTimes(1)
  await act(async () => {})
})

// Prototype books.html `.bk-card`: a cover carrying the book's title and
// author, then the title, its chapters, reading progress and the way in.
it("gives each book a cover with its title and author", async () => {
  const book = {
    id: "bk_1", title: "Linear algebra", description: "Matrices as maps", status: "ready", chapter_count: 4,
    page_count: 8, updated_at: 1, created_at: 1, group: "mine", visibility: "private", author: "Lin",
    reading: { percent: 25, visited_pages: 2, total_pages: 8 },
  }
  render(
    <BookLibrary
      books={[book as never]}
      loading={false}
      error={null}
      onRetry={vi.fn()}
      canCreate
      onNewBook={vi.fn()}
      onSelectBook={vi.fn()}
      onDeleteBook={vi.fn()}
    />
  )
  const cover = screen.getAllByTestId('book-cover').at(-1)!
  expect(cover.textContent).toContain('Linear algebra')
  expect(screen.getByRole('progressbar', { name: /Reading progress/ }).getAttribute('aria-valuenow')).toBe('25')
  await act(async () => {})
})

it("lists the latest book first and opens the chosen one where one left off", async () => {
  const onSelectBook = vi.fn()
  const reading = {
    id: "bk_1", title: "Linear algebra", description: "Matrices as maps", status: "ready", chapter_count: 4,
    page_count: 8, updated_at: 2, created_at: 1, group: "mine", visibility: "private",
    reading: { current_page_id: "pg_3", percent: 25, visited_pages: 2, total_pages: 8 },
  }
  const unread = { ...reading, id: "bk_2", title: "Series", updated_at: 3, reading: { current_page_id: "", percent: 0, visited_pages: 0, total_pages: 5 } }
  render(
    <BookLibrary books={[reading as never, unread as never]} loading={false} error={null} onRetry={vi.fn()} canCreate
      onNewBook={vi.fn()} onSelectBook={onSelectBook} onDeleteBook={vi.fn()} />
  )
  const rows = screen.getAllByTestId('book-row')
  expect(rows.map(row => row.textContent)).toEqual([expect.stringContaining('Series'), expect.stringContaining('Linear algebra')])
  expect(within(screen.getByTestId('book-detail')).getByRole('button', { name: 'Start reading' })).toBeTruthy()
  fireEvent.click(rows[1])
  fireEvent.click(within(screen.getByTestId('book-detail')).getByRole('button', { name: 'Continue reading' }))
  expect(onSelectBook).toHaveBeenCalledWith('bk_1', '')
  await waitFor(() => expect(bookApi.get).toHaveBeenCalledWith('bk_1', expect.anything()))
  await act(async () => {})
})

it("asks before deleting a book", async () => {
  const onDeleteBook = vi.fn()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  const book = { id: "bk_1", title: "Series", description: "", status: "ready", updated_at: 1, created_at: 1, group: "mine", visibility: "private" }
  render(<BookLibrary books={[book as never]} loading={false} error={null} onRetry={vi.fn()} canCreate onNewBook={vi.fn()} onSelectBook={vi.fn()} onDeleteBook={onDeleteBook} />)
  for (const times of [0, 1]) {
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete book' }))
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(times + 1))
    expect(onDeleteBook).toHaveBeenCalledTimes(times)
  }
  confirm.mockRestore()
  await act(async () => {})
})

// Prototype books.html `.bk-hero` right side: this chapter's quiz, one mark per question.
it("shows the reading chapter's quiz results beside Continue reading", async () => {
  const reading = {
    id: "bk_1", title: "Linear algebra", description: "", status: "ready", chapter_count: 4, page_count: 8,
    updated_at: 2, created_at: 1, group: "mine", visibility: "private",
    reading: { current_page_id: "pg_3", percent: 25, visited_pages: 2, total_pages: 8 },
  }
  bookApi.get.mockResolvedValue({
    pages: [{ id: "pg_3", blocks: [{ id: "b1", type: "quiz", status: "ready", payload: { questions: [
      { question_id: "q1" }, { question_id: "q2" }, { question_id: "q3" },
    ] } }] }],
    progress: { quiz_attempts: [
      { page_id: "pg_3", block_id: "b1", question_id: "q1", is_correct: true, timestamp: 1 },
      { page_id: "pg_3", block_id: "b1", question_id: "q2", is_correct: false, timestamp: 1 },
    ] },
  })
  render(
    <BookLibrary books={[reading as never]} loading={false} error={null} onRetry={vi.fn()} canCreate
      onNewBook={vi.fn()} onSelectBook={vi.fn()} onDeleteBook={vi.fn()} />
  )
  const quiz = await screen.findByRole('list', { name: "This chapter's quiz" })
  expect(within(quiz).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Right', 'Wrong', ''])
  expect(screen.getByText('Wrong answers went to your mistakes in Practice.')).toBeTruthy()
  await act(async () => {})
})
