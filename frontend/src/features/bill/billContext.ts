import { createContext, type Dispatch } from 'react'
import type { BillAction } from './billReducer'
import type { BillState } from './billTypes'

export interface BillContextValue {
  state: BillState
  dispatch: Dispatch<BillAction>
}

export const BillContext = createContext<BillContextValue | null>(null)
