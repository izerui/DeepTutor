import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { installImeKeyGuard } from '@/lib/ime-key-guard'

let remove: () => void
beforeEach(() => { remove = installImeKeyGuard(window) })
afterEach(() => { remove(); cleanup() })

function field() {
  const seen = vi.fn()
  render(<input onKeyDown={event => seen(event.key)} />)
  return { input: screen.getByRole('textbox'), seen }
}

it('keeps every key of a composition from the page', () => {
  const { input, seen } = field()
  for (const key of ['Enter', 'Escape', 'ArrowDown', ',']) fireEvent.keyDown(input, { key, isComposing: true })
  expect(seen).not.toHaveBeenCalled()
})

it('recognises the late Enter Safari sends after the composition ended', () => {
  const { input, seen } = field()
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
  expect(seen).not.toHaveBeenCalled()
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
  expect(seen).toHaveBeenCalledExactlyOnceWith('Enter')
})

it('lets ordinary typing on an Android keyboard through', () => {
  const { input, seen } = field()
  fireEvent.keyDown(input, { key: 'Unidentified', keyCode: 229 })
  expect(seen).toHaveBeenCalledOnce()
})
