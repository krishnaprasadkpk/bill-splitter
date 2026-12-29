import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import {
  addRecentSplit,
  loadRecentSplits,
  saveRecentSplits,
  type RecentSplit,
} from './recentSplits'
import { deleteSplit, listSplits, saveSplit } from './splitsApi'

interface AccountSplits {
  userId: string
  splits: RecentSplit[] | 'failed'
}

export interface RecentSplits {
  splits: RecentSplit[]
  /** Signed in, but the account's splits haven't arrived yet. */
  loading: boolean
  failed: boolean
  save: (split: RecentSplit) => void
  remove: (id: string) => void
}

/**
 * Recent splits live in this browser for guests and in the account once signed in. Signing in
 * moves the browser's guest splits into the account.
 */
export function useRecentSplits(): RecentSplits {
  const { user } = useAuth()
  const userId = user?.id
  const [local, setLocal] = useState(() => loadRecentSplits())
  const [account, setAccount] = useState<AccountSplits | null>(null)

  useEffect(() => {
    if (userId === undefined) return
    let ignore = false
    async function moveGuestSplitsAndLoad() {
      const guestSplits = loadRecentSplits()
      // Oldest first, so the account lists them in the same newest-first order. Saves are
      // upserts, so if this stops halfway, the next attempt can safely start over.
      for (const split of [...guestSplits].reverse()) await saveSplit(split)
      if (guestSplits.length > 0) saveRecentSplits([])
      return listSplits()
    }
    moveGuestSplitsAndLoad().then(
      (splits) => {
        if (ignore) return
        setLocal([])
        setAccount({ userId, splits })
      },
      () => {
        if (!ignore) setAccount({ userId, splits: 'failed' })
      },
    )
    return () => {
      ignore = true
    }
  }, [userId])

  // Ignore a list fetched for someone else who used this browser before.
  const accountSplits = account && account.userId === userId ? account.splits : null

  if (userId === undefined) {
    return {
      // Shown even while the login check runs: signing in empties this list anyway.
      splits: local,
      loading: false,
      failed: false,
      save: (split) => {
        const next = addRecentSplit(local, split)
        setLocal(next)
        saveRecentSplits(next)
      },
      remove: (id) => {
        const next = local.filter((split) => split.id !== id)
        setLocal(next)
        saveRecentSplits(next)
      },
    }
  }

  function updateAccount(change: (splits: RecentSplit[]) => RecentSplit[]) {
    setAccount((current) =>
      current && Array.isArray(current.splits)
        ? { ...current, splits: change(current.splits) }
        : current,
    )
  }

  return {
    // Until the account answers, keep showing the guest splits that are being moved into it.
    splits: Array.isArray(accountSplits) ? accountSplits : local,
    loading: accountSplits === null,
    failed: accountSplits === 'failed',
    // Update the screen right away and save in the background (optimistic update).
    save: (split) => {
      updateAccount((splits) => addRecentSplit(splits, split))
      saveSplit(split).catch(() => undefined)
    },
    remove: (id) => {
      updateAccount((splits) => splits.filter((split) => split.id !== id))
      deleteSplit(id).catch(() => undefined)
    },
  }
}
