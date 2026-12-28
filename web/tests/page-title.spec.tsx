import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { DocumentTitle, PageTitle } from '@/components/layout/PageTitle'

let path = '/practice-sets'
vi.mock('next/navigation', () => ({ usePathname: () => path }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
afterEach(cleanup)

const page = (heading?: React.ReactNode) => <><DocumentTitle />{heading}</>

it('names the browser tab after the thing, then the place', () => {
  const { rerender } = render(page(<PageTitle>Limits drill</PageTitle>))
  expect(document.title).toBe('Limits drill · Practice sets · DeepTutor')
  rerender(page(<PageTitle>Series drill</PageTitle>))
  expect(document.title).toBe('Series drill · Practice sets · DeepTutor')
  // The heading left with its page: nothing of it may stay in the tab.
  act(() => rerender(page()))
  expect(document.title).toBe('Practice sets · DeepTutor')
})

it('does not repeat the place, and leaves greetings out', () => {
  path = '/market'
  const { rerender } = render(page(<PageTitle>Learning market</PageTitle>))
  expect(document.title).toBe('Learning market · DeepTutor')
  path = '/chat'
  rerender(page(<PageTitle silent>Good morning.</PageTitle>))
  expect(document.title).toBe('Ask the tutor · DeepTutor')
})
