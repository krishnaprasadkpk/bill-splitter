import type { BillState } from '@/features/bill/billTypes'
import { toBillState } from '@/features/bill/draftStorage'

export interface RecentSplit {
  id: string
  bill: BillState
}

const STORAGE_KEY = 'bill-splitter:recent:v1'
export const MAX_RECENT_SPLITS = 20

/** Finished or set-aside splits, newest first, kept on this device (guests only). */
export function loadRecentSplits(storage?: Storage): RecentSplit[] {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(STORAGE_KEY)
    const saved: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(saved)) return []
    return saved.flatMap((entry: unknown) => {
      if (typeof entry !== 'object' || entry === null) return []
      const { id, bill } = entry as Record<string, unknown>
      const parsed = toBillState(bill)
      return typeof id === 'string' && parsed ? [{ id, bill: parsed }] : []
    })
  } catch {
    return []
  }
}

export function saveRecentSplits(splits: readonly RecentSplit[], storage?: Storage): void {
  try {
    ;(storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(splits))
  } catch {
    // Storage can be full or blocked (private mode); history is a nice-to-have.
  }
}

/** Puts a split at the top of the list (replacing an older copy), dropping the oldest. */
export function addRecentSplit(splits: readonly RecentSplit[], split: RecentSplit): RecentSplit[] {
  return [split, ...splits.filter((entry) => entry.id !== split.id)].slice(0, MAX_RECENT_SPLITS)
}
