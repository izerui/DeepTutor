import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { MessageSquare, Microscope } from 'lucide-react'
import { initI18n } from '@/i18n/init'
import PageCustomizeDialog from '@/components/customization/PageCustomizeDialog'
import { DEFAULT_PAGE_CUSTOMIZATION, type PageCustomization } from '@/lib/page-customization'
import StarterSuggestions from '@/components/chat/home/StarterSuggestions'
import { AppRail } from '@/components/layout/AppRail'
import { AreaTabs } from '@/components/layout/AreaTabs'

initI18n('en')
const harness = vi.hoisted(() => ({
  save: vi.fn(),
  value: null as PageCustomization | null,
}))
vi.mock('@/context/PageCustomizationContext', () => ({
  usePageCustomization: () => ({
    value: harness.value,
    save: harness.save,
    loading: false,
    error: false,
  }),
}))
vi.mock('@/lib/api', () => ({
  apiUrl: (url: string) => url,
  apiFetch: vi.fn(async () => ({
    ok: true,
    json: async () => ({ suggestions: [], stale: false, status: 'no-material' }),
  })),
}))
vi.mock('@/components/customization/PageCustomizeButton', () => ({
  PageCustomizeButton: () => <button>Customize page</button>,
}))
vi.mock('next/navigation', () => ({
  usePathname: () => '/learning/new',
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/workspace-scope', () => ({
  activeWorkspaceId: () => 'workspace-a',
  scopedUrl: (url: string) => url,
  assetPath: (url: string) => url,
  selectWorkspace: vi.fn(),
}))
vi.mock('@/hooks/useAuthStatus', () => ({ useAuthStatus: () => ({ enabled: true, loading: false, isAdmin: false }) }))
vi.mock('@/lib/auth', () => ({ fetchAuthStatus: () => Promise.resolve(null), invalidateAuthStatusCache: () => undefined }))
vi.mock('@/hooks/useChatWorkspaces', () => ({ useChatWorkspaces: () => ({ workspaces: [], error: '' }) }))
vi.mock('@/lib/practice-api', () => ({ getPracticeSummary: () => Promise.resolve({ due: 0 }) }))
const capabilities = [
  { value: '', label: 'Chat', description: 'Chat', icon: MessageSquare, allowedTools: [] },
  {
    value: 'deep_research',
    label: 'Research',
    description: 'Research',
    icon: Microscope,
    allowedTools: [],
  },
]
beforeEach(() => {
  harness.value = structuredClone(DEFAULT_PAGE_CUSTOMIZATION)
  harness.save.mockResolvedValue(undefined)
})
function dialog(close = vi.fn()) {
  return render(
    <PageCustomizeDialog
      page="chat"
      initial={harness.value!}
      capabilities={capabilities}
      onClose={close}
    />
  )
}

it('saves selected controls and modes without changing core chat', async () => {
  const close = vi.fn()
  dialog(close)
  expect(screen.queryByRole('switch', { name: /^Chat/ })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('switch', { name: /Research/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Input tools' }))
  fireEvent.click(screen.getByRole('switch', { name: 'Voice input' }))
  fireEvent.click(screen.getByRole('switch', { name: 'MCP connectors' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(close).toHaveBeenCalled())
  expect(harness.save).toHaveBeenCalledWith(
    'chat',
    expect.objectContaining({
      hidden_modes: ['deep_research'],
      controls: expect.objectContaining({ voice: false, mcp: false, skills: true }),
    })
  )
})
it('edits prompt titles/content, adds, removes, and restores the translated defaults', () => {
  dialog()
  fireEvent.click(screen.getByRole('button', { name: 'Starting prompts' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Display title 1' }), {
    target: { value: 'My starter' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Add prompt' }))
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Remove prompt 5' }))
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Restore this category' }))
  expect(screen.getByRole('textbox', { name: 'Display title 1' })).not.toHaveValue('My starter')
})
it('keeps the draft on save failure and does not save on cancel', async () => {
  const close = vi.fn()
  harness.save.mockRejectedValueOnce(new Error('offline'))
  dialog(close)
  fireEvent.click(screen.getByRole('button', { name: 'Input tools' }))
  fireEvent.click(screen.getByRole('switch', { name: 'Voice input' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('alert')
  expect(screen.getByRole('switch', { name: 'Voice input' })).not.toBeChecked()
  expect(close).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(close).toHaveBeenCalledOnce()
  expect(harness.save).toHaveBeenCalledOnce()
})
it('uses custom starting prompts literally and hides an empty category', async () => {
  harness.value!.chat.starters = {
    explain: [{ label: 'Personal title', prompt: 'Private customized content' }],
    solve: [],
  }
  const pick = vi.fn()
  const prefill = vi.fn()
  await act(async () => {
    render(<StarterSuggestions onPick={pick} onPrefill={prefill} />)
  })
  expect(screen.queryByText('Solve')).not.toBeInTheDocument()
  fireEvent.click(screen.getByText('Explain'))
  fireEvent.click(screen.getByRole('button', { name: 'Personal title' }))
  expect(prefill).toHaveBeenCalledWith('Private customized content')
  expect(pick).not.toHaveBeenCalled()
})
it('drops a hidden way to learn from the rail and from its area, and keeps the rest', () => {
  harness.value!.learning.hidden_features = ['mastery', 'practice']
  render(<><AppRail compact={false} canExpand /><AreaTabs area="learning" /></>)
  expect(screen.queryByRole('link', { name: 'Mistake book' })).toBeNull()
  expect(screen.queryByRole('link', { name: 'Learning path' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Books' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Learning market' })).toHaveAttribute('href', '/market')
})
it('keeps every area reachable when every way to learn is hidden', () => {
  // Older choices could hide the market and courses; those are areas now and stay.
  harness.value!.learning.hidden_features = ['books', 'mastery', 'practice', 'reading', 'market', 'courses']
  render(<AppRail compact={false} canExpand />)
  expect(screen.getByRole('link', { name: 'Learning market' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'My learning' })).toBeInTheDocument()
  // With reading material hidden the library opens on the notebooks.
  expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('href', '/notebooks')
})
