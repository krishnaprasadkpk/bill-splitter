import { useEffect } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { settlementOf } from '@/features/bill/settlement'
import { useBill } from '@/features/bill/useBill'
import { saveSplit } from './splitsApi'

const SAVE_DELAY_MS = 1000

/**
 * Keeps the open split saved to the account while it changes (for example as payments are
 * marked received), so other devices see it. Waits for a pause in typing before saving.
 */
export function SplitSync() {
  const { state } = useBill()
  const { status } = useAuth()

  useEffect(() => {
    const { id } = state
    if (status !== 'signedIn' || id === undefined || !settlementOf(state)) return
    const timer = setTimeout(() => {
      saveSplit({ id, bill: state }).catch(() => undefined)
    }, SAVE_DELAY_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [state, status])

  return null
}
