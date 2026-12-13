import type { AdjustmentType, AllocationRule } from '@/domain/itemized'

export interface Friend {
  id: string
  name: string
}

export type SplitMode = 'equal' | 'custom' | 'itemized'

/** Raw form values are kept as strings so half-typed input like "12." is never lost. */
export interface ItemDraft {
  id: string
  name: string
  amount: string
  /** friendId -> portions eaten; a missing key means the friend did not share this item. */
  portions: Record<string, number>
}

export interface AdjustmentDraft {
  id: string
  label: string
  type: AdjustmentType
  allocation: AllocationRule
  amount: string
}

export interface BillState {
  title: string
  friends: Friend[]
  payerId: string | null
  mode: SplitMode
  total: string
  customAmounts: Record<string, string>
  items: ItemDraft[]
  adjustments: AdjustmentDraft[]
}
