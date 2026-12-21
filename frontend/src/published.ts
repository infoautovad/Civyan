import { api, ApiError } from './api'

export type Collection = 'projects' | 'articles' | 'careers'
type Entry = {
  id: number | string
  slug: string
  title: string
  summary: string
  body: string
  category: string
  division: string
  kind: string
  status: string
  demo: boolean
}

export async function publishedList(group: Collection, signal: AbortSignal): Promise<Entry[]> {
  if (import.meta.env.MODE === 'pages') {
    const { pagesContent } = await import('./pages-content')
    return pagesContent.filter((entry) => entry.type === group)
  }
  return (await api<{ items: Entry[] }>(`/${group}`, { signal })).items
}

export async function publishedEntry(group: Collection, slug: string, signal: AbortSignal) {
  if (import.meta.env.MODE === 'pages') {
    const entry = (await publishedList(group, signal)).find((candidate) => candidate.slug === slug)
    if (!entry) throw new ApiError('Published entry not found.', 404)
    return entry
  }
  return api<Entry>(`/${group}/${encodeURIComponent(slug)}`, { signal })
}
