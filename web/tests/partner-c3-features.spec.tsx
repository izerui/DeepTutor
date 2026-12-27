import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StreamEvent } from '@/features/chat/model/protocol'
import { initI18n } from '@/i18n/init'

const api = vi.hoisted(() => ({
  getPartner: vi.fn(),
  getPartnerSessions: vi.fn(async () => []),
  getPartnerWebContinuity: vi.fn(async () => ({ enabled: false, session_key: null })),
  setPartnerWebContinuity: vi.fn(async (_id: string, selection: unknown) => selection),
  startPartner: vi.fn(async () => ({})),
  stopPartner: vi.fn(async () => undefined),
  resumePartnerSession: vi.fn(async () => ({ active_session_key: null })),
  getPartnerMcpStatus: vi.fn(),
  retryPartnerMcpServer: vi.fn(),
  getPartnerAssets: vi.fn(async () => ({ knowledge_bases: [], skills: [], notebooks: [] })),
  getPartnerWorkspaces: vi.fn(async () => []),
  getSoulSources: vi.fn(async () => ({ library: [], personas: [] })),
}))
const chatProps = vi.hoisted(() => ({ last: null as null | Record<string, unknown> }))

vi.mock('next/navigation', () => ({ usePathname: () => '/',
  useParams: () => ({ partnerId: 'ada' }),
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))
vi.mock('@/hooks/useAuthStatus', () => ({
  useAuthStatus: () => ({
    loading: false,
    enabled: false,
    userId: 'local-admin',
    isAdmin: true,
    statusAvailable: true,
  }),
}))
vi.mock('@/context/AppShellContext', () => ({ useAppShell: () => ({ sidebarCollapsed: false, setSidebarCollapsed: vi.fn() }) }))
vi.mock('@/components/chat/home/WhoPicker', () => ({ WhoPicker: () => null }))
vi.mock('@/lib/partners-api', () => api)
vi.mock('@/components/partners/PartnerChat', () => ({
  default: (props: Record<string, unknown>) => {
    chatProps.last = props
    return <div data-testid="chat">{props.pausedNotice as React.ReactNode}</div>
  },
}))
vi.mock('@/components/partners/PartnerConfigure', () => ({ default: () => null }))
vi.mock('@/components/partners/PartnerChannels', () => ({ default: () => null }))
vi.mock('@/components/partners/PartnerArchives', () => ({ default: () => null }))
vi.mock('@/components/notebook/SaveToNotebookModal', () => ({ default: () => null }))

initI18n('en')

afterEach(() => {
  vi.clearAllMocks()
  chatProps.last = null
})

describe('partner detail', () => {
  it('pauses a stopped partner behind a Start banner instead of starting it', async () => {
    const { default: PartnerDetailPage } = await import('@/app/(workspace)/partners/[partnerId]/page')
    api.getPartner.mockResolvedValue({ partner_id: 'ada', name: 'Ada', running: false, can_manage: true, channels: [] })
    render(<PartnerDetailPage />)
    const banner = await screen.findByRole('status')
    expect(banner.textContent).toContain('Ada is stopped')
    expect(api.startPartner).not.toHaveBeenCalled()
    fireEvent.click(screen.getAllByRole('button', { name: /start/i }).find((button) => banner.contains(button))!)
    await waitFor(() => expect(api.startPartner).toHaveBeenCalledWith('ada'))
  })

  it('keeps a running partner unpaused and offers New chat / History', async () => {
    const { default: PartnerDetailPage } = await import('@/app/(workspace)/partners/[partnerId]/page')
    api.getPartner.mockResolvedValue({ partner_id: 'ada', name: 'Ada', running: true, can_manage: true, channels: [] })
    api.getPartnerSessions.mockResolvedValue([
      { session_key: 'old', title: 'Integration by parts', message_count: 4, updated_at: '2026-11-30T10:00:00Z', last_message: '', archived: true },
    ] as never)
    render(<PartnerDetailPage />)
    await screen.findByTestId('chat')
    expect(chatProps.last?.pausedNotice).toBeUndefined()
    expect(screen.getByRole('button', { name: /new chat/i })).toBeDisabled()
    // The list stands beside the chat; choosing one opens it straight back into it.
    fireEvent.click(await screen.findByText('Integration by parts'))
    await waitFor(() => expect(api.resumePartnerSession).toHaveBeenCalledWith('ada', 'old'))
    await waitFor(() => expect(chatProps.last?.sessionKey).toBe('old'))
  })

  it('offers a shared partner as a copy and never pauses it', async () => {
    const { default: PartnerDetailPage } = await import('@/app/(workspace)/partners/[partnerId]/page')
    api.getPartner.mockResolvedValue({ partner_id: 'ada', name: 'Ada', running: false, can_manage: false, channels: [] })
    render(<PartnerDetailPage />)
    await screen.findByTestId('chat')
    expect(chatProps.last?.pausedNotice).toBeUndefined()
    fireEvent.click(screen.getByRole('tab', { name: 'How it is set up' }))
    const copies = screen.getAllByRole('link', { name: /make my own copy/i })
    expect(copies[0].getAttribute('href')).toBe('/partners/new?from=ada')
  })
})

describe('sources strip', () => {
  it('groups library hits by file with their pages, and lists web pages', async () => {
    const { collectSourceGroups } = await import('@/components/partners/PartnerSourcesStrip')
    const events = [
      {
        type: 'sources',
        content: '',
        source: '',
        stage: '',
        metadata: {
          sources: [
            { type: 'rag', kb_name: 'Calculus', title: 'tongji.pdf', page: '134' },
            { type: 'rag', kb_name: 'Calculus', title: 'tongji.pdf', page_label: '135' },
            { type: 'rag', kb_name: 'Calculus', title: 'tongji.pdf', page: '134' },
            { type: 'web', url: 'https://example.org/a', title: '' },
          ],
        },
      },
    ] as unknown as StreamEvent[]
    expect(collectSourceGroups(events)).toEqual([
      { kind: 'library', label: 'Calculus', detail: 'tongji.pdf', pages: ['134', '135'], url: '' },
      { kind: 'web', label: 'example.org', detail: '', pages: [], url: 'https://example.org/a' },
    ])
    expect(collectSourceGroups(undefined)).toEqual([])
  })
})

describe('channel badges', () => {
  it('reads saved listener state, not the unsaved form', async () => {
    const { channelBadge } = await import('@/components/partners/channel-status')
    const t = (key: string) => key
    const base = { channel: 'feishu', available: true, runtimeLoaded: true, partnerRunning: true, t }
    expect(channelBadge({ ...base, available: false, runtime: undefined, draftEnabled: false }).label).toBe('Unavailable')
    expect(channelBadge({ ...base, runtime: undefined, draftEnabled: false }).label).toBe('Not connected')
    expect(channelBadge({ ...base, runtime: undefined, draftEnabled: true }).label).toBe('Not saved')
    const entry = (status: string) => ({ enabled: true, running: true, setup: { status } })
    expect(channelBadge({ ...base, runtime: entry('connected'), draftEnabled: true })).toEqual({ label: 'Connected', tone: 'ok' })
    expect(channelBadge({ ...base, runtime: entry('error'), draftEnabled: true })).toEqual({ label: 'Connection failed', tone: 'bad' })
    expect(channelBadge({ ...base, runtime: entry('action_required'), draftEnabled: true }).label).toBe('Configuration required')
    expect(channelBadge({ ...base, partnerRunning: false, runtime: entry(''), draftEnabled: true }).label).toBe('Partner stopped')
  })
})

describe('MCP server issues', () => {
  it('shows a failed server and retries it', async () => {
    const { default: McpServerIssues } = await import('@/components/partners/McpServerIssues')
    api.getPartnerMcpStatus.mockResolvedValue([
      { name: 'arxiv', status: 'connected', error: '', tool_count: 2 },
      { name: 'wolfram', status: 'error', error: 'timed out', tool_count: 0 },
    ])
    api.retryPartnerMcpServer.mockResolvedValue({
      retried: true,
      servers: [{ name: 'wolfram', status: 'connected', error: '', tool_count: 3 }],
    })
    const onReconnected = vi.fn()
    render(<McpServerIssues onReconnected={onReconnected} />)
    expect(await screen.findByText('wolfram')).toBeTruthy()
    expect(screen.queryByText('arxiv')).toBeNull()
    expect(screen.getByText('Connection failed')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /retry/i }))
    await waitFor(() => expect(api.retryPartnerMcpServer).toHaveBeenCalledWith('wolfram'))
    await waitFor(() => expect(onReconnected).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull()
  })
})
