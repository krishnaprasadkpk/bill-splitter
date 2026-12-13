import { allocateByWeight } from './allocate'
import { addPaise, negatePaise, ZERO_PAISE, type Paise } from './money'
import type { ParticipantAmount, ParticipantId } from './split'

export interface ItemShare {
  participantId: ParticipantId
  /** Positive integer consumption weight, e.g. 2 and 1 for a 2:1 split. */
  weight: number
}

export interface BillItem {
  id: string
  name: string
  /** Authoritative cost of the whole line, not a unit price. */
  lineTotal: Paise
  shares: readonly ItemShare[]
}

export type AdjustmentType = 'discount' | 'tax' | 'service-charge' | 'tip' | 'fee'

/**
 * - `proportional`: split by each participant's item subtotal (fair for percentage-based amounts).
 * - `equal`: split evenly across all participants (suits flat amounts like tips or delivery).
 */
export type AllocationRule = 'proportional' | 'equal'

export const DEFAULT_ALLOCATION: Readonly<Record<AdjustmentType, AllocationRule>> = {
  discount: 'proportional',
  tax: 'equal',
  'service-charge': 'equal',
  tip: 'equal',
  fee: 'equal',
}

/** A bill-level amount such as a tax or discount, shared according to its allocation rule. */
export interface BillAdjustment {
  id: string
  label: string
  type: AdjustmentType
  allocation: AllocationRule
  /** Non-negative amount as printed on the receipt; discounts are subtracted. */
  amount: Paise
}

export interface ItemizedBill {
  participantIds: readonly ParticipantId[]
  items: readonly BillItem[]
  adjustments: readonly BillAdjustment[]
}

export interface ParticipantBreakdown {
  participantId: ParticipantId
  itemSubtotal: Paise
  /** Signed allocations: discounts are negative, charges positive. */
  adjustments: readonly { adjustmentId: string; amount: Paise }[]
  finalShare: Paise
}

export type ItemizedSplitError =
  | { code: 'NO_PARTICIPANTS' }
  | { code: 'DUPLICATE_PARTICIPANT'; participantId: ParticipantId }
  | { code: 'INVALID_ITEM_TOTAL'; itemId: string }
  | { code: 'UNASSIGNED_ITEM'; itemId: string }
  | { code: 'UNKNOWN_PARTICIPANT'; itemId: string; participantId: ParticipantId }
  | { code: 'DUPLICATE_ASSIGNMENT'; itemId: string; participantId: ParticipantId }
  | { code: 'INVALID_WEIGHT'; itemId: string; participantId: ParticipantId }
  | { code: 'INVALID_ADJUSTMENT_AMOUNT'; adjustmentId: string }
  | { code: 'DISCOUNT_EXCEEDS_SUBTOTAL' }
  | { code: 'ZERO_SUBTOTAL_WITH_ADJUSTMENT'; adjustmentId: string }
  | { code: 'NEGATIVE_SHARE'; participantId: ParticipantId }

export type ItemizedSplitResult =
  | { ok: true; total: Paise; breakdown: ParticipantBreakdown[] }
  | { ok: false; errors: ItemizedSplitError[] }

export function splitItemizedBill(bill: ItemizedBill): ItemizedSplitResult {
  const errors = validateBill(bill)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const subtotals = new Map<ParticipantId, Paise>(bill.participantIds.map((id) => [id, ZERO_PAISE]))
  for (const item of bill.items) {
    if (item.shares.length === 0) continue
    const amounts = allocateByWeight(
      item.lineTotal,
      item.shares.map((share) => share.weight),
    )
    item.shares.forEach((share, index) => {
      const current = subtotals.get(share.participantId) ?? ZERO_PAISE
      subtotals.set(share.participantId, addPaise(current, amounts[index] ?? ZERO_PAISE))
    })
  }

  const subtotalList = bill.participantIds.map((id) => subtotals.get(id) ?? ZERO_PAISE)
  const itemTotal = addPaise(...subtotalList)

  const adjustmentAllocations = bill.adjustments.map((adjustment) => {
    const signed =
      adjustment.type === 'discount' ? negatePaise(adjustment.amount) : adjustment.amount
    if (adjustment.allocation === 'equal') {
      return allocateByWeight(
        signed,
        bill.participantIds.map(() => 1),
      )
    }
    return itemTotal === 0
      ? bill.participantIds.map(() => ZERO_PAISE)
      : allocateByWeight(signed, subtotalList)
  })

  const breakdown = bill.participantIds.map((participantId, participantIndex) => {
    const itemSubtotal = subtotalList[participantIndex] ?? ZERO_PAISE
    const adjustments = bill.adjustments.map((adjustment, adjustmentIndex) => ({
      adjustmentId: adjustment.id,
      amount: adjustmentAllocations[adjustmentIndex]?.[participantIndex] ?? ZERO_PAISE,
    }))
    const finalShare = addPaise(itemSubtotal, ...adjustments.map((entry) => entry.amount))
    return { participantId, itemSubtotal, adjustments, finalShare }
  })

  // Equal discounts can exceed what a light orderer consumed.
  const negativeShares = breakdown.filter((entry) => entry.finalShare < 0)
  if (negativeShares.length > 0) {
    return {
      ok: false,
      errors: negativeShares.map(({ participantId }) => ({
        code: 'NEGATIVE_SHARE',
        participantId,
      })),
    }
  }

  return {
    ok: true,
    total: addPaise(...breakdown.map((entry) => entry.finalShare)),
    breakdown,
  }
}

export function toParticipantAmounts(
  breakdown: readonly ParticipantBreakdown[],
): ParticipantAmount[] {
  return breakdown.map(({ participantId, finalShare }) => ({ participantId, amount: finalShare }))
}

function validateBill(bill: ItemizedBill): ItemizedSplitError[] {
  const errors: ItemizedSplitError[] = []
  const known = new Set<ParticipantId>()

  if (bill.participantIds.length === 0) {
    errors.push({ code: 'NO_PARTICIPANTS' })
  }
  for (const participantId of bill.participantIds) {
    if (known.has(participantId)) {
      errors.push({ code: 'DUPLICATE_PARTICIPANT', participantId })
    }
    known.add(participantId)
  }

  for (const item of bill.items) {
    if (!Number.isSafeInteger(item.lineTotal) || item.lineTotal < 0) {
      errors.push({ code: 'INVALID_ITEM_TOTAL', itemId: item.id })
    }
    if (item.lineTotal > 0 && item.shares.length === 0) {
      errors.push({ code: 'UNASSIGNED_ITEM', itemId: item.id })
    }
    const seen = new Set<ParticipantId>()
    for (const { participantId, weight } of item.shares) {
      if (!known.has(participantId)) {
        errors.push({ code: 'UNKNOWN_PARTICIPANT', itemId: item.id, participantId })
      }
      if (seen.has(participantId)) {
        errors.push({ code: 'DUPLICATE_ASSIGNMENT', itemId: item.id, participantId })
      }
      seen.add(participantId)
      if (!Number.isSafeInteger(weight) || weight <= 0) {
        errors.push({ code: 'INVALID_WEIGHT', itemId: item.id, participantId })
      }
    }
  }

  const itemTotal = bill.items.reduce((sum, item) => sum + Math.max(item.lineTotal, 0), 0)
  let discountTotal = 0
  for (const adjustment of bill.adjustments) {
    if (!Number.isSafeInteger(adjustment.amount) || adjustment.amount < 0) {
      errors.push({ code: 'INVALID_ADJUSTMENT_AMOUNT', adjustmentId: adjustment.id })
      continue
    }
    if (adjustment.type === 'discount') discountTotal += adjustment.amount
    if (itemTotal === 0 && adjustment.amount > 0 && adjustment.allocation === 'proportional') {
      errors.push({ code: 'ZERO_SUBTOTAL_WITH_ADJUSTMENT', adjustmentId: adjustment.id })
    }
  }

  if (discountTotal > itemTotal) {
    errors.push({ code: 'DISCOUNT_EXCEEDS_SUBTOTAL' })
  }

  return errors
}
