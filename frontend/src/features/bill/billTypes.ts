import type { AdjustmentType, AllocationRule } from '@/domain/itemized'
import type { Paise } from '@/domain/money'

export interface Friend {
  id: string
  name: string
  /** Where this friend receives money when they paid the bill. Raw input, validated on use. */
  upiId?: string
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
  /** Stable ID, so saving the split again (here or to the account) updates the same entry. */
  id?: string
  /** ISO date the split was started; shown in Recent splits. Missing on older saved drafts. */
  createdAt?: string
  title: string
  friends: Friend[]
  payerId: string | null
  mode: SplitMode
  total: string
  customAmounts: Record<string, string>
  items: ItemDraft[]
  adjustments: AdjustmentDraft[]
  /**
   * friendId -> amount the payer confirmed receiving. UPI never reports back to this app, so a
   * payment only counts once the payer marks it. Storing the amount shows when the bill changed.
   */
  receivedPayments: Record<string, Paise>
}
