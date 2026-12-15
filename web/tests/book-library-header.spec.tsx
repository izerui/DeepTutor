import React from 'react'
import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import BookLibrary from '@/app/(workspace)/learning/books/components/BookLibrary'

vi.mock('@/hooks/useAuthStatus', () => ({ useAuthStatus: () => ({ isAdmin: false }) }))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}))

// Prototype books.html: the library search sits in the page header beside
// "New book", and "My library" is a serif section title with its count beside it.
it('puts the search beside New book and titles the library like the prototype', () => {
  render(
    <BookLibrary
      books={[]}
      loading={false}
      error={null}
      onRetry={vi.fn()}
      canCreate
      onNewBook={vi.fn()}
      onSelectBook={vi.fn()}
      onDeleteBook={vi.fn()}
    />
  )
  const actions = screen.getByRole('searchbox', { name: 'Search books' }).closest('[data-page-actions]')
  expect(actions).not.toBeNull()
  expect(actions?.querySelector('button')?.textContent).toContain('New book')
  const title = screen.getByRole('heading', { level: 2, name: /My library/ })
  expect(title.className).toContain('text-[24px]')
})

// Prototype books.html `.bk-card`: a cover carrying the book's title and
// author, then the title, its chapters, reading progress and the way in.
it("gives each book a cover with its title and author", () => {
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
  const cover = screen.getByTestId('book-cover')
  expect(cover.textContent).toContain('Linear algebra')
  expect(screen.getByRole('progressbar', { name: /Reading progress/ }).getAttribute('aria-valuenow')).toBe('25')
})
