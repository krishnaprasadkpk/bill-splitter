import type { Paise } from '@/domain/money'
import type { BillState } from './billTypes'
import { computeSplit } from './computeSplit'

export interface SettlementSummary {
  total: Paise
  /** Friends who owe the payer something. */
  debtors: number
  /** Debtors the payer has not marked as paid (or whose share changed since). */
  pending: number
}

/** How far a bill is settled; null while the split itself is not finished. */
export function settlementOf(bill: BillState): SettlementSummary | null {
  const outcome = computeSplit(bill)
  if (!outcome.ok) return null
  const debtors = outcome.rows.filter((row) => row.owes > 0)
  const pending = debtors.filter((row) => bill.receivedPayments[row.friend.id] !== row.owes)
  return { total: outcome.total, debtors: debtors.length, pending: pending.length }
}

export function isSettled(bill: BillState): boolean {
  const summary = settlementOf(bill)
  return summary !== null && summary.pending === 0
}
