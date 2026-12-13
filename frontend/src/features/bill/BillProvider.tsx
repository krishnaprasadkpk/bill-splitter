import { useReducer, type ReactNode } from 'react'
import { BillContext } from './billContext'
import { billReducer, initialBillState } from './billReducer'
import type { BillState } from './billTypes'

interface BillProviderProps {
  children: ReactNode
  initialState?: BillState
}

export function BillProvider({ children, initialState = initialBillState }: BillProviderProps) {
  const [state, dispatch] = useReducer(billReducer, initialState)
  return <BillContext value={{ state, dispatch }}>{children}</BillContext>
}
