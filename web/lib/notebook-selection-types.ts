// Shared types used by Notebook reference pickers.

export interface Notebook {
  id: string;
  name: string;
  description: string;
  record_count: number;
  color: string;
}

export interface NotebookRecord {
  id: string;
  title: string;
  summary?: string;
  user_query: string;
  output: string;
  type: string;
}

export interface SelectedRecord extends NotebookRecord {
  notebookId: string;
  notebookName: string;
}

export function getTypeColor(type: string): string {
  switch (type) {
    case "solve":
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
    case "question":
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
    case "research":
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
    case "chat":
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
    case "co_writer":
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
    default:
      return "bg-[var(--muted)] text-ink-tag border-[var(--border)]";
  }
}
