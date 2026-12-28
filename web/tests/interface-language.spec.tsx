import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { LANGUAGE_STORAGE_KEY } from '@/context/app-shell-storage'
import { browserLanguage, decideLanguage, localLanguage } from '@/context/interface-language'

const speaks = (...tags: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(tags)

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

it('reads the first browser language the interface has, and keeps the exact tag for answers', () => {
  expect(browserLanguage(['nl-NL', 'zh-TW', 'en'])).toEqual({ language: 'zh', tag: 'zh-TW' })
  expect(browserLanguage(['en-GB', 'zh'])).toEqual({ language: 'en', tag: 'en-GB' })
  expect(browserLanguage(['nl-NL'])).toBeNull()
})

it('opens the sign-in page in the browser language and remembers nothing', () => {
  speaks('zh-CN')
  expect(localLanguage().language).toBe('zh')
  expect(decideLanguage({ language: 'en', response_language: 'en', personal: false, language_set: false })).toEqual({
    language: 'zh', response: 'zh', remember: false, saveToAccount: false,
  })
})

it('follows what the account chose, whatever this browser remembered', () => {
  speaks('en-US')
  localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
  expect(decideLanguage({ language: 'zh', response_language: 'zh-tw', personal: true, language_set: true })).toEqual({
    language: 'zh', response: 'zh-tw', remember: true, saveToAccount: false,
  })
})

it('gives an account without a language the browser language, once', () => {
  speaks('zh-TW', 'en')
  // "en" here was written down by an earlier version, not chosen.
  localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
  expect(decideLanguage({ language: 'en', response_language: 'en', personal: true, language_set: false })).toEqual({
    language: 'zh', response: 'zh-tw', remember: true, saveToAccount: true,
  })
  localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ja')
  expect(decideLanguage({ language: 'en', personal: true, language_set: false })?.language).toBe('ja')
})

it('leaves the page alone when the answer makes no sense', () => {
  expect(decideLanguage({ language: 'xx', personal: true, language_set: true })).toBeNull()
})
