import { initialBillState } from './billReducer'
import type { BillState } from './billTypes'

const STORAGE_KEY = 'bill-splitter:draft:v1'
const MODES = new Set(['equal', 'custom', 'itemized'])

/** Restores the bill in progress, so closing the tab or reloading the page loses nothing. */
export function loadDraft(storage?: Storage): BillState {
  try {
    // Reading localStorage itself can throw when the browser blocks storage.
    const raw = (storage ?? globalThis.localStorage).getItem(STORAGE_KEY)
    if (!raw) return initialBillState
    return toBillState(JSON.parse(raw)) ?? initialBillState
  } catch {
    return initialBillState
  }
}

/** Checks the shape of a bill read from storage, filling in fields added in later versions. */
export function toBillState(value: unknown): BillState | null {
  return isBillState(value) ? { ...initialBillState, ...value } : null
}

export function saveDraft(state: BillState, storage?: Storage): void {
  try {
    ;(storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage can be full or blocked (private mode); the app still works without it.
  }
}

export function hasDraftContent(state: BillState): boolean {
  return state.friends.length > 0 || state.items.length > 0 || state.total.trim() !== ''
}

function isBillState(value: unknown): value is Partial<BillState> {
  if (typeof value !== 'object' || value === null) return false
  const draft = value as Record<string, unknown>
  return (
    Array.isArray(draft.friends) &&
    Array.isArray(draft.items) &&
    Array.isArray(draft.adjustments) &&
    typeof draft.mode === 'string' &&
    MODES.has(draft.mode)
  )
}
