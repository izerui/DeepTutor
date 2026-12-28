import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { nameControls } from '@/lib/changed-settings'
import { onRowKey } from '@/shared/ui/row-key'

afterEach(cleanup)

it('opens the row only when the row itself has the focus', () => {
  const open = vi.fn()
  render(<div role="button" tabIndex={0} data-testid="row" onKeyDown={onRowKey(open)}><button>Delete</button><input /></div>)
  // fireEvent answers false when the page cancelled the key.
  expect(fireEvent.keyDown(screen.getByText('Delete'), { key: 'Enter' })).toBe(true)
  expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: ' ' })).toBe(true)
  expect(open).not.toHaveBeenCalled()
  fireEvent.keyDown(screen.getByTestId('row'), { key: 'Enter' })
  expect(open).toHaveBeenCalledOnce()
})

it('names a setting after its row unless it has a name of its own', () => {
  const { container } = render(<div><span id="t">Voice</span><button role="switch" aria-checked={false} /><select aria-label="Speed" /></div>)
  nameControls(container, 't')
  expect(screen.getByRole('switch', { name: 'Voice' })).toBeTruthy()
  expect(screen.getByRole('combobox', { name: 'Speed' })).toBeTruthy()
})
