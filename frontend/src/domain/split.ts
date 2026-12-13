import { allocateByWeight } from './allocate'
import { addPaise, subtractPaise, toPaise, ZERO_PAISE, type Paise } from './money'

export type ParticipantId = string

export interface ParticipantAmount {
  participantId: ParticipantId
  amount: Paise
}

export interface Reimbursement {
  from: ParticipantId
  to: ParticipantId
  amount: Paise
}

/** Splits a final bill total equally; rounding paise go to earlier participants. */
export function splitEqually(
  total: Paise,
  participantIds: readonly ParticipantId[],
): ParticipantAmount[] {
  const amounts = allocateByWeight(
    total,
    participantIds.map(() => 1),
  )
  return participantIds.map((participantId, index) => ({
    participantId,
    amount: amounts[index] ?? ZERO_PAISE,
  }))
}

/**
 * Returns how much of the total is still unassigned by custom amounts.
 * Zero means the split reconciles; negative means it is over-assigned.
 */
export function customSplitDifference(total: Paise, amounts: readonly ParticipantAmount[]): Paise {
  return subtractPaise(total, addPaise(...amounts.map((entry) => entry.amount)))
}

/** Everyone except the payer reimburses the payer for their nonzero share. */
export function reimbursementsToPayer(
  shares: readonly ParticipantAmount[],
  payerId: ParticipantId,
): Reimbursement[] {
  return shares
    .filter((share) => share.participantId !== payerId && share.amount > 0)
    .map((share) => ({ from: share.participantId, to: payerId, amount: toPaise(share.amount) }))
}
