import { scopedUrl } from '@/lib/workspace-scope'
import { apiFetch, apiUrl } from '@/lib/api'
import type { NotebookEntry } from '@/lib/notebook-api'

const ROOT = '/api/question-notebook/practice'
export type PracticeRating = 'again' | 'hard' | 'good' | 'easy'
export interface PracticeSummary {
  total: number
  mistakes: number
  open_mistakes?: number
  due: number
  overdue: number
  reviewed_today: number
  next_due_at: number | null
  day_end: number
  timezone: string
  unavailable_workspaces?: string[]
}
export interface PracticeRef {
  id: number
  content_workspace_id?: string
  content_workspace_name?: string
  /** For the "Up next" list: the question text and whether it is a mistake. */
  title?: string
  mistake?: boolean
}
export interface PracticeQuestion {
  content_workspace_id?: string
  content_workspace_name?: string
  entry: NotebookEntry
  state: { version: number; review_count: number; is_mistake: boolean; due_at: number | null }
}
export type PracticeMetric = 'questions' | 'mistakes' | 'reviews'
export type PracticeCounts = Record<PracticeMetric, number>
export interface PracticeAnalytics {
  timezone: string
  days: number
  start_date: string
  end_date: string
  updated_at: number
  daily: (PracticeCounts & { date: string })[]
  sources: (PracticeCounts & { source: string })[]
  totals: PracticeCounts
  /** Reviews recalled ("good"/"easy"); divide by totals.reviews for accuracy. */
  correct_reviews?: number
  /** Mistakes answered correctly (closed) in the window. */
  resolved_mistakes?: number
  /** Knowledge points currently mastered on the mastery paths in scope. */
  mastered_points?: number
}
export interface PracticeInsightEvent {
  kind: 'captured' | 'review'
  at: number
  rating: PracticeRating | null
  correct: boolean | null
  self_report: boolean
  answer: string
  /** Why this attempt was wrong, when one was written for it. */
  reason?: string
}
export interface PracticeMastery {
  source: 'path' | 'tag'
  name: string
  status: 'mastered' | 'learning' | 'new' | string
  attempts: { at: number; correct: boolean }[]
  correct_count: number
  path_id: string
  path_name: string
  module_name: string
  ordinal: number
  review_due_at: number | null
}
/** The side panel beside a practice question: where it came from and how it stands. */
export interface PracticeInsight {
  entry_id: number
  course_id: string
  course_name: string
  material_title?: string
  open_mistake: boolean
  review_number: number
  timeline: PracticeInsightEvent[]
  /** The due date each outcome would set: ``again`` (answered wrong) and ``good``. */
  preview: { again: number; good: number }
  mastery: PracticeMastery | null
}
export const getPracticeInsight = (id: number, workspaceId?: string) =>
  request<PracticeInsight>(`/questions/${id}/insight`, undefined, workspaceId)
export const getPracticeAnalytics = (courseId = '', days = 30, workspaceId?: string) =>
  request<PracticeAnalytics>(
    `/analytics?${params(courseId)}&days=${days}&all_workspaces=${workspaceId === '*'}`,
    undefined,
    workspaceId === '*' ? '' : workspaceId
  )
export interface ImportPreview {
  token: string | null
  total: number
  valid: number
  errors: { row: number; message: string }[]
  samples: { question: string; question_type: string; correct_answer: string; tags: string[] }[]
}
export class PracticeRequestError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}
async function request<T>(path: string, init?: RequestInit, workspaceId?: string): Promise<T> {
  const response = await apiFetch(
    apiUrl(workspaceId === undefined ? `${ROOT}${path}` : scopedUrl(`${ROOT}${path}`, workspaceId)),
    { cache: 'no-store', ...init }
  )
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new PracticeRequestError(
      typeof body.detail === 'string' ? body.detail : `Request failed: ${response.status}`,
      response.status
    )
  }
  return response.json() as Promise<T>
}
const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
function params(courseId = ''): string {
  return new URLSearchParams({
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    course_id: courseId,
  }).toString()
}
export const getPracticeSummary = (courseId = '', workspaceId?: string) =>
  request<PracticeSummary>(
    `/summary?${params(courseId)}&all_workspaces=${workspaceId === '*'}`,
    undefined,
    workspaceId === '*' ? '' : workspaceId
  )
export const getPracticeQueue = (courseId = '', workspaceId?: string) =>
  request<PracticeQuestion[]>(
    `/queue?${params(courseId)}&all_workspaces=${workspaceId === '*'}`,
    undefined,
    workspaceId === '*' ? '' : workspaceId
  )
export const getPracticeQuestion = (id: number, workspaceId?: string) =>
  request<PracticeQuestion>(`/questions/${id}`, undefined, workspaceId)
export const checkPracticeAnswer = (id: number, answer: string, workspaceId?: string) =>
  request<{ correct: boolean | null }>(`/questions/${id}/check`, json({ answer }), workspaceId)
export const savePracticeReview = (
  id: number,
  body: {
    request_id: string
    version: number
    rating: PracticeRating
    answer: string
    self_report?: boolean
  },
  workspaceId?: string
) =>
  request<{ due_at: number; correct: boolean | null; rating: PracticeRating; is_mistake: boolean }>(
    `/questions/${id}/review`,
    json(body),
    workspaceId
  )
/** Prototype 这次的错因: one sentence on this wrong answer, and the earlier mistake it repeats. */
export interface PracticeMistakeReason {
  /** Empty when the task model had nothing to say. */
  reason: string
  /** When the same kind of mistake was made before (seconds), else null. */
  same_as_at: number | null
}
/**
 * Ask why an answer is wrong. ``request_id`` is the review it is (or will be)
 * saved under: call it with a checked-wrong answer before saving, or after a
 * self-assessed review rated "again"/"hard". The reason is stored on that review.
 */
export const explainPracticeMistake = (
  id: number,
  body: { request_id: string; answer: string },
  workspaceId?: string
) =>
  request<PracticeMistakeReason>(`/questions/${id}/mistake-reason`, json(body), workspaceId)
export function previewPracticeImport(file: File, target: 'bank' | 'mistakes', courseId = '') {
  const data = new FormData()
  data.append('file', file)
  data.append('target', target)
  data.append('course_id', courseId)
  return request<ImportPreview>('/import/preview', { method: 'POST', body: data })
}
export const commitPracticeImport = (token: string) =>
  request<{ created: number; duplicates: number }>('/import/commit', json({ token }))
export async function downloadPracticeTemplate(format: 'csv' | 'xlsx') {
  const response = await apiFetch(apiUrl(`${ROOT}/import/template?format=${format}`))
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  const url = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `practice-template.${format}`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
