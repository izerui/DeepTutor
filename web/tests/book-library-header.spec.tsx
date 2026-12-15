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
