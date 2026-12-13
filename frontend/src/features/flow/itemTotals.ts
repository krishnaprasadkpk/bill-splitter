import { addPaise, negatePaise, parseRupees, ZERO_PAISE, type Paise } from '@/domain/money'
import type { BillState, ItemDraft } from '@/features/bill/billTypes'

export function isAssigned(item: ItemDraft): boolean {
  return Object.values(item.portions).some((portions) => portions > 0)
}

export function itemLabel(item: ItemDraft, index: number): string {
  return item.name.trim() || `Item ${String(index + 1)}`
}

function sumPrices(items: readonly ItemDraft[]): Paise {
  return addPaise(ZERO_PAISE, ...items.map((item) => parseRupees(item.amount) ?? ZERO_PAISE))
}

/** Running totals for the items step. Invalid amounts count as zero until they are fixed. */
export function itemTotals(state: BillState): { bill: Paise; left: Paise } {
  const charges = state.adjustments.map((adjustment) => {
    const amount = parseRupees(adjustment.amount) ?? ZERO_PAISE
    return adjustment.type === 'discount' ? negatePaise(amount) : amount
  })
  return {
    bill: addPaise(sumPrices(state.items), ...charges),
    left: sumPrices(state.items.filter((item) => !isAssigned(item))),
  }
}
