import { apiRequest } from '@/shared/lib/api'
import { toBillState } from '@/features/bill/draftStorage'
import type { RecentSplit } from './recentSplits'

/** The signed-in user's saved splits, newest first. Entries that fail the bill check are skipped. */
export async function listSplits(): Promise<RecentSplit[]> {
  const data = await apiRequest('/api/splits')
  if (!Array.isArray(data)) throw new Error('Unexpected splits response')
  return data.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return []
    const { id, bill } = entry as Record<string, unknown>
    const parsed = toBillState(bill)
    return typeof id === 'string' && parsed ? [{ id, bill: { ...parsed, id } }] : []
  })
}

/** Creates or updates the split with this ID, so repeating a save is harmless. */
export async function saveSplit({ id, bill }: RecentSplit): Promise<void> {
  await apiRequest(`/api/splits/${encodeURIComponent(id)}`, { method: 'PUT', body: { bill } })
}

export async function deleteSplit(id: string): Promise<void> {
  await apiRequest(`/api/splits/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
