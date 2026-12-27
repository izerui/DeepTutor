import type { NotebookRecordItem } from '@/lib/notebook-api'

const LABELS: Record<string, string> = {
  chat: 'Chat',
  tutorbot: 'Partner',
  research: 'Research',
  co_writer: 'Co-Writer',
  video_learning: 'Video Learning',
}

/** The record's source label: its kind, or the partner's name. */
export function recordBadgeLabel(record: NotebookRecordItem, t: (key: string) => string): string {
  const partner = typeof record.metadata?.partner_name === 'string' ? record.metadata.partner_name.trim() : ''
  if (record.type === 'tutorbot' && partner) return partner
  return LABELS[record.type] ? t(LABELS[record.type]) : record.type
}
