import { useEffect, useReducer, type ReactNode } from 'react'
import { BillContext } from './billContext'
import { billReducer } from './billReducer'
import type { BillState } from './billTypes'
import { loadDraft, saveDraft } from './draftStorage'

interface BillProviderProps {
  children: ReactNode
  /** Starts from this bill instead of the saved draft (used by tests). */
  initialState?: BillState
}

export function BillProvider({ children, initialState }: BillProviderProps) {
  const [state, dispatch] = useReducer(billReducer, initialState, (given) => given ?? loadDraft())

  useEffect(() => {
    saveDraft(state)
  }, [state])

  return <BillContext value={{ state, dispatch }}>{children}</BillContext>
}
