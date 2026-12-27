'use client'

import { PageContainer } from '@/components/layout/FeaturePage'
import { useSwitchFade } from '@/components/common/useSwitchFade'
import { useEffect, useRef, useState } from 'react'
import { stripBasePath } from '@/lib/workspace-scope'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { List } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import SettingsNav from './SettingsNav'
import { SettingsToolbar } from './SettingsToolbar'
import { SettingsLoadStatusBanner } from './SettingsLoadStatusBanner'
import Modal from '@/components/common/Modal'
import { SETTING_PARAM } from '@/features/settings/navigation/settings-items'
import { useSettings } from '@/features/settings/store/SettingsStore'

export default function SettingsMain({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const pathname = usePathname()
  const router = useRouter()
  const { hasUnsavedChanges, saveDraft, saving, toast, setActiveSection } = useSettings()
  const [mobileOpen, setMobileOpen] = useState(false)
  /** Where the learner was heading when unsaved changes stopped them. */
  const [leaving, setLeaving] = useState<string | null>(null)
  const [leaveFailed, setLeaveFailed] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const priorPath = useRef(pathname)
  const section = pathname.split('/')[2] || 'general'
  useSwitchFade(content, section)

  useEffect(() => {
    setActiveSection(section)
    scroller.current?.scrollTo({ top: 0, behavior: 'instant' })
    if (priorPath.current !== pathname) content.current?.focus({ preventScroll: true })
    priorPath.current = pathname
  }, [pathname, section, setActiveSection])

  // A search led to one row: once its page has drawn it, bring it into view and mark it.
  const wanted = useSearchParams()?.get(SETTING_PARAM) ?? ''
  useEffect(() => {
    const root = content.current
    if (!wanted || !root) return
    const title = t(wanted) as string
    let done = false
    const find = () => {
      const row = [...root.querySelectorAll<HTMLElement>('[data-setting]')].find((item) => item.dataset.setting === title)
      if (done || !row) return
      done = true
      watch.disconnect()
      // Only this column scrolls; scrollIntoView would also push the app frame around it.
      const view = scroller.current
      if (view) {
        const top = row.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop
        view.scrollTo({ top: top - (view.clientHeight - row.offsetHeight) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      }
      row.setAttribute('data-found', '')
      row.querySelector<HTMLElement>('input, select, textarea, button, [role=switch]')?.focus({ preventScroll: true })
      window.setTimeout(() => row.removeAttribute('data-found'), 1900)
    }
    const watch = new MutationObserver(find)
    watch.observe(root, { childList: true, subtree: true })
    find()
    const stop = window.setTimeout(() => watch.disconnect(), 8000)
    return () => {
      window.clearTimeout(stop)
      watch.disconnect()
    }
  }, [t, wanted, section])

  // Leaving with unsaved changes asks first: any in-app link that goes outside
  // Settings waits for the answer, then continues to where it was heading.
  useEffect(() => {
    if (!hasUnsavedChanges) return
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (!link || link.target || link.origin !== window.location.origin) return
      const path = stripBasePath(link.pathname)
      if (path === '/settings' || path.startsWith('/settings/')) return
      event.preventDefault()
      event.stopPropagation()
      setLeaving(path + link.search + link.hash)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [hasUnsavedChanges])
  const leave = () => {
    const destination = leaving
    setLeaving(null)
    if (destination) router.push(destination)
  }

  return (
    <div className="flex h-full min-h-0" data-settings-shell>
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-[var(--border-soft)] pt-4 md:flex">
        <SettingsNav />
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-12 shrink-0 items-center border-b border-[var(--border-soft)] px-4 md:hidden">
          <button
            type="button"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] font-medium"
          >
            <List size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('Settings sections')}
          </button>
        </div>
        <div
          ref={scroller}
          data-settings-scroll
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]"
        >
          <PageContainer ref={content} tabIndex={-1} className="pb-20 outline-none">
            {/* Forms keep a reading width inside the page. */}
            <div className="max-w-[980px]">
              <SettingsLoadStatusBanner />
              {children}
            </div>
          </PageContainer>
        </div>
        <SettingsToolbar />
      </div>
      <Modal
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={t('Settings')}
        width="sm"
      >
        <div className="flex h-[70dvh] flex-col pt-3">
          <SettingsNav onNavigate={() => setMobileOpen(false)} />
        </div>
      </Modal>
      <Modal
        isOpen={leaving !== null}
        onClose={() => {
          if (!saving) setLeaving(null)
        }}
        title={t('Keep your changes?')}
        width="sm"
      >
        <div className="space-y-5 p-5">
          {leaveFailed && (
            <p role="alert" className="text-sm text-[var(--destructive)]">
              {toast}
            </p>
          )}
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            {t(
              'Save a draft before leaving. You can return and apply it later; your current settings will keep working.'
            )}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setLeaving(null)}
              className="rounded-sm border border-[var(--border)] px-3 py-2 text-sm"
            >
              {t('Keep editing')}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                const saved = await saveDraft()
                if (saved === null) return
                if (saved) leave()
                else setLeaveFailed(true)
              }}
              className="rounded-sm bg-[var(--primary)] px-3 py-2 text-sm text-[var(--primary-foreground)] disabled:opacity-40"
            >
              {t('Save draft and return')}
            </button>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={leave}
            className="text-xs text-[var(--muted-foreground)] underline underline-offset-4"
          >
            {t('Leave without saving')}
          </button>
        </div>
      </Modal>
    </div>
  )
}
