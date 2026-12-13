import {
  splitItemizedBill,
  type BillAdjustment,
  type BillItem,
  type ItemizedSplitError,
} from '@/domain/itemized'
import {
  addPaise,
  formatRupees,
  negatePaise,
  parseRupees,
  ZERO_PAISE,
  type Paise,
} from '@/domain/money'
import { customSplitDifference, splitEqually, type ParticipantAmount } from '@/domain/split'
import type { BillState, Friend } from './billTypes'

export interface ShareLine {
  label: string
  amount: Paise
}

export interface SummaryRow {
  friend: Friend
  /** Item subtotal and adjustments; empty for equal and custom splits. */
  lines: ShareLine[]
  share: Paise
  /** What this friend must send the payer; zero for the payer. */
  owes: Paise
}

export type SplitOutcome =
  | { ok: true; total: Paise; payer: Friend; rows: SummaryRow[]; payerReceives: Paise }
  | { ok: false; problems: string[] }

type SharesResult =
  | { ok: true; shares: ParticipantAmount[]; lines: Map<string, ShareLine[]> }
  | { ok: false; problems: string[] }

/**
 * Derives the split from the current bill. It is recomputed on every render instead of being
 * stored in state, so the summary can never drift out of sync with the inputs.
 */
export function computeSplit(state: BillState): SplitOutcome {
  if (state.friends.length === 0) {
    return { ok: false, problems: ['Add at least one friend.'] }
  }

  const problems: string[] = []
  const payer = state.friends.find((friend) => friend.id === state.payerId)
  if (!payer) problems.push('Choose who paid the bill.')

  const result = computeShares(state)
  if (!result.ok) problems.push(...result.problems)

  if (!payer || !result.ok) return { ok: false, problems }

  const shareById = new Map(result.shares.map((entry) => [entry.participantId, entry.amount]))
  const rows = state.friends.map((friend) => {
    const share = shareById.get(friend.id) ?? ZERO_PAISE
    return {
      friend,
      lines: result.lines.get(friend.id) ?? [],
      share,
      owes: friend.id === payer.id ? ZERO_PAISE : share,
    }
  })

  return {
    ok: true,
    payer,
    rows,
    total: addPaise(...rows.map((row) => row.share)),
    payerReceives: addPaise(...rows.map((row) => row.owes)),
  }
}

function computeShares(state: BillState): SharesResult {
  switch (state.mode) {
    case 'equal':
      return computeEqual(state)
    case 'custom':
      return computeCustom(state)
    case 'itemized':
      return computeItemized(state)
  }
}

function parseTotal(input: string): { total: Paise } | { problem: string } {
  if (input.trim() === '') return { problem: 'Enter the bill total.' }
  const total = parseRupees(input)
  if (total === null) return { problem: 'Enter a valid bill total, for example 1200 or 1200.50.' }
  if (total === 0) return { problem: 'The bill total must be more than ₹0.' }
  return { total }
}

function computeEqual(state: BillState): SharesResult {
  const parsed = parseTotal(state.total)
  if ('problem' in parsed) return { ok: false, problems: [parsed.problem] }
  return {
    ok: true,
    shares: splitEqually(
      parsed.total,
      state.friends.map((friend) => friend.id),
    ),
    lines: new Map(),
  }
}

function computeCustom(state: BillState): SharesResult {
  const problems: string[] = []
  const parsed = parseTotal(state.total)
  if ('problem' in parsed) problems.push(parsed.problem)

  const shares: ParticipantAmount[] = []
  for (const friend of state.friends) {
    const input = state.customAmounts[friend.id] ?? ''
    const amount = input.trim() === '' ? ZERO_PAISE : parseRupees(input)
    if (amount === null) {
      problems.push(`Enter a valid amount for ${friend.name}.`)
    } else {
      shares.push({ participantId: friend.id, amount })
    }
  }

  if (problems.length > 0 || 'problem' in parsed) return { ok: false, problems }

  const difference = customSplitDifference(parsed.total, shares)
  if (difference > 0) {
    return {
      ok: false,
      problems: [`${formatRupees(difference)} of the total is not assigned yet.`],
    }
  }
  if (difference < 0) {
    return {
      ok: false,
      problems: [`Amounts are more than the total by ${formatRupees(negatePaise(difference))}.`],
    }
  }
  return { ok: true, shares, lines: new Map() }
}

function computeItemized(state: BillState): SharesResult {
  if (state.items.length === 0) {
    return { ok: false, problems: ['Add at least one item.'] }
  }

  const problems: string[] = []
  const itemNames = new Map<string, string>()
  const items: BillItem[] = []
  state.items.forEach((draft, index) => {
    const name = draft.name.trim() || `Item ${index + 1}`
    itemNames.set(draft.id, name)
    const lineTotal = parseRupees(draft.amount)
    if (lineTotal === null) {
      problems.push(`Enter a valid price for ${name}.`)
      return
    }
    items.push({
      id: draft.id,
      name,
      lineTotal,
      shares: state.friends
        .filter((friend) => (draft.portions[friend.id] ?? 0) > 0)
        .map((friend) => ({ participantId: friend.id, weight: draft.portions[friend.id] ?? 0 })),
    })
  })

  const adjustmentLabels = new Map<string, string>()
  const adjustments: BillAdjustment[] = []
  for (const draft of state.adjustments) {
    const label = draft.label.trim() || 'Charge'
    adjustmentLabels.set(draft.id, label)
    const amount = parseRupees(draft.amount)
    if (amount === null) {
      problems.push(`Enter a valid amount for ${label}.`)
      continue
    }
    adjustments.push({
      id: draft.id,
      label,
      type: draft.type,
      allocation: draft.allocation,
      amount,
    })
  }

  if (problems.length > 0) return { ok: false, problems }

  const result = splitItemizedBill({
    participantIds: state.friends.map((friend) => friend.id),
    items,
    adjustments,
  })

  if (!result.ok) {
    const friendNames = new Map(state.friends.map((friend) => [friend.id, friend.name]))
    return {
      ok: false,
      problems: result.errors.map((error) =>
        describeError(error, { itemNames, adjustmentLabels, friendNames }),
      ),
    }
  }

  const lines = new Map<string, ShareLine[]>()
  for (const entry of result.breakdown) {
    lines.set(entry.participantId, [
      { label: 'Items', amount: entry.itemSubtotal },
      ...entry.adjustments
        .filter((adjustment) => adjustment.amount !== 0)
        .map((adjustment) => ({
          label: adjustmentLabels.get(adjustment.adjustmentId) ?? 'Charge',
          amount: adjustment.amount,
        })),
    ])
  }

  return {
    ok: true,
    shares: result.breakdown.map((entry) => ({
      participantId: entry.participantId,
      amount: entry.finalShare,
    })),
    lines,
  }
}

interface NameLookups {
  itemNames: Map<string, string>
  adjustmentLabels: Map<string, string>
  friendNames: Map<string, string>
}

function describeError(error: ItemizedSplitError, names: NameLookups): string {
  switch (error.code) {
    case 'UNASSIGNED_ITEM':
      return `Choose who shared ${names.itemNames.get(error.itemId) ?? 'an item'}.`
    case 'DISCOUNT_EXCEEDS_SUBTOTAL':
      return 'Discounts cannot be more than the item total.'
    case 'ZERO_SUBTOTAL_WITH_ADJUSTMENT':
      return `${names.adjustmentLabels.get(error.adjustmentId) ?? 'A charge'} is split by item cost, but no items cost anything. Split it equally instead.`
    case 'NEGATIVE_SHARE':
      return `${names.friendNames.get(error.participantId) ?? 'Someone'}'s share would be below ₹0. Reduce the discount or split it by item cost.`
    default:
      return 'Some bill details are invalid. Please review the items and charges.'
  }
}
