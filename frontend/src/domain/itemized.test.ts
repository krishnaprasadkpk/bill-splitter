import { describe, expect, it } from 'vitest'
import { splitItemizedBill, toParticipantAmounts, type ItemizedBill } from './itemized'
import { toPaise } from './money'
import { reimbursementsToPayer } from './split'

const rupees = (value: number) => toPaise(value * 100)

// Worked example from docs/PROJECT_OVERVIEW.md section 6.5.
const restaurantBill: ItemizedBill = {
  participantIds: ['alice', 'bob', 'carol'],
  items: [
    {
      id: 'pizza',
      name: 'Pizza',
      lineTotal: rupees(600),
      shares: [
        { participantId: 'alice', weight: 1 },
        { participantId: 'bob', weight: 1 },
      ],
    },
    {
      id: 'pasta',
      name: 'Pasta',
      lineTotal: rupees(300),
      shares: [{ participantId: 'carol', weight: 1 }],
    },
    {
      id: 'drinks',
      name: 'Drinks',
      lineTotal: rupees(300),
      shares: [
        { participantId: 'alice', weight: 1 },
        { participantId: 'bob', weight: 1 },
        { participantId: 'carol', weight: 1 },
      ],
    },
  ],
  adjustments: [
    {
      id: 'discount',
      label: 'Bill discount',
      type: 'discount',
      allocation: 'proportional',
      amount: rupees(120),
    },
    { id: 'tax', label: 'Tax', type: 'tax', allocation: 'proportional', amount: rupees(54) },
    {
      id: 'service',
      label: 'Service charge',
      type: 'service-charge',
      allocation: 'proportional',
      amount: rupees(60),
    },
  ],
}

describe('splitItemizedBill', () => {
  it('reproduces the documented worked example', () => {
    const result = splitItemizedBill(restaurantBill)
    if (!result.ok) throw new Error(JSON.stringify(result.errors))

    expect(result.total).toBe(rupees(1194))
    for (const entry of result.breakdown) {
      expect(entry.itemSubtotal).toBe(rupees(400))
      expect(entry.adjustments).toEqual([
        { adjustmentId: 'discount', amount: rupees(-40) },
        { adjustmentId: 'tax', amount: rupees(18) },
        { adjustmentId: 'service', amount: rupees(20) },
      ])
      expect(entry.finalShare).toBe(rupees(398))
    }

    expect(reimbursementsToPayer(toParticipantAmounts(result.breakdown), 'alice')).toEqual([
      { from: 'bob', to: 'alice', amount: rupees(398) },
      { from: 'carol', to: 'alice', amount: rupees(398) },
    ])
  })

  it('conserves the total when charges do not divide evenly', () => {
    const result = splitItemizedBill({
      participantIds: ['a', 'b', 'c'],
      items: [
        {
          id: 'meal',
          name: 'Meal',
          lineTotal: toPaise(10000),
          shares: [
            { participantId: 'a', weight: 2 },
            { participantId: 'b', weight: 1 },
            { participantId: 'c', weight: 1 },
          ],
        },
      ],
      adjustments: [
        { id: 'tax', label: 'Tax', type: 'tax', allocation: 'proportional', amount: toPaise(333) },
      ],
    })
    if (!result.ok) throw new Error(JSON.stringify(result.errors))

    expect(result.total).toBe(10333)
    expect(result.breakdown.map((entry) => entry.finalShare)).toEqual([5167, 2583, 2583])
  })

  it('reports invalid bills instead of calculating', () => {
    const result = splitItemizedBill({
      participantIds: ['a'],
      items: [
        { id: 'unassigned', name: 'Tea', lineTotal: toPaise(500), shares: [] },
        {
          id: 'stale',
          name: 'Coffee',
          lineTotal: toPaise(500),
          shares: [{ participantId: 'removed-friend', weight: 1 }],
        },
      ],
      adjustments: [
        {
          id: 'd',
          label: 'Discount',
          type: 'discount',
          allocation: 'proportional',
          amount: toPaise(5000),
        },
      ],
    })

    expect(result).toEqual({
      ok: false,
      errors: [
        { code: 'UNASSIGNED_ITEM', itemId: 'unassigned' },
        { code: 'UNKNOWN_PARTICIPANT', itemId: 'stale', participantId: 'removed-friend' },
        { code: 'DISCOUNT_EXCEEDS_SUBTOTAL' },
      ],
    })
  })

  it('rejects a proportional charge when there is nothing to allocate it against', () => {
    const result = splitItemizedBill({
      participantIds: ['a'],
      items: [],
      adjustments: [
        {
          id: 'service',
          label: 'Service',
          type: 'service-charge',
          allocation: 'proportional',
          amount: toPaise(100),
        },
      ],
    })

    expect(result).toEqual({
      ok: false,
      errors: [{ code: 'ZERO_SUBTOTAL_WITH_ADJUSTMENT', adjustmentId: 'service' }],
    })
  })
})

describe('splitItemizedBill allocation rules', () => {
  // Bob ordered ₹100 and Carol ₹900.
  const items: ItemizedBill['items'] = [
    {
      id: 'soup',
      name: 'Soup',
      lineTotal: rupees(100),
      shares: [{ participantId: 'bob', weight: 1 }],
    },
    {
      id: 'thali',
      name: 'Thali',
      lineTotal: rupees(900),
      shares: [{ participantId: 'carol', weight: 1 }],
    },
  ]

  it('splits proportional tax by consumption and an equal tip evenly', () => {
    const result = splitItemizedBill({
      participantIds: ['bob', 'carol'],
      items,
      adjustments: [
        { id: 'gst', label: 'GST', type: 'tax', allocation: 'proportional', amount: rupees(50) },
        { id: 'tip', label: 'Tip', type: 'tip', allocation: 'equal', amount: rupees(100) },
      ],
    })
    if (!result.ok) throw new Error(JSON.stringify(result.errors))

    expect(result.breakdown.map((entry) => entry.adjustments)).toEqual([
      [
        { adjustmentId: 'gst', amount: rupees(5) },
        { adjustmentId: 'tip', amount: rupees(50) },
      ],
      [
        { adjustmentId: 'gst', amount: rupees(45) },
        { adjustmentId: 'tip', amount: rupees(50) },
      ],
    ])
    expect(result.total).toBe(rupees(1150))
  })

  it('allows an equal charge even when no items were entered', () => {
    const result = splitItemizedBill({
      participantIds: ['bob', 'carol'],
      items: [],
      adjustments: [
        { id: 'fee', label: 'Delivery', type: 'fee', allocation: 'equal', amount: rupees(40) },
      ],
    })

    expect(result.ok && result.breakdown.map((entry) => entry.finalShare)).toEqual([
      rupees(20),
      rupees(20),
    ])
  })

  it('rejects an equal discount that pushes a share below zero', () => {
    const result = splitItemizedBill({
      participantIds: ['bob', 'carol'],
      items,
      adjustments: [
        {
          id: 'promo',
          label: 'Promo',
          type: 'discount',
          allocation: 'equal',
          amount: rupees(300),
        },
      ],
    })

    expect(result).toEqual({
      ok: false,
      errors: [{ code: 'NEGATIVE_SHARE', participantId: 'bob' }],
    })
  })
})
