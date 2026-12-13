import { describe, expect, it } from 'vitest'
import { initialBillState } from './billReducer'
import type { BillState } from './billTypes'
import { computeSplit } from './computeSplit'

const friends = [
  { id: 'alice', name: 'Alice' },
  { id: 'bob', name: 'Bob' },
  { id: 'carol', name: 'Carol' },
]

function bill(overrides: Partial<BillState>): BillState {
  return { ...initialBillState, friends, payerId: 'alice', ...overrides }
}

describe('computeSplit', () => {
  it('asks for friends first', () => {
    expect(computeSplit(initialBillState)).toEqual({
      ok: false,
      problems: ['Add at least one friend.'],
    })
  })

  it('lists every missing input at once', () => {
    expect(computeSplit(bill({ payerId: null }))).toEqual({
      ok: false,
      problems: ['Choose who paid the bill.', 'Enter the bill total.'],
    })
  })

  it('rejects a zero total with a readable rupee sign', () => {
    expect(computeSplit(bill({ total: '0' }))).toEqual({
      ok: false,
      problems: ['The bill total must be more than ₹0.'],
    })
  })

  it('splits equally and the payer owes nothing', () => {
    const outcome = computeSplit(bill({ total: '1,200' }))
    if (!outcome.ok) throw new Error(outcome.problems.join())

    expect(outcome.rows.map((row) => [row.friend.name, row.share, row.owes])).toEqual([
      ['Alice', 40000, 0],
      ['Bob', 40000, 40000],
      ['Carol', 40000, 40000],
    ])
    expect(outcome.payerReceives).toBe(80000)
  })

  it.each([
    [{ alice: '500', bob: '500' }, '₹200.00 of the total is not assigned yet.'],
    [{ alice: '500', bob: '500', carol: '300' }, 'Amounts are more than the total by ₹100.00.'],
    [{ alice: 'abc' }, 'Enter a valid amount for Alice.'],
  ])('explains custom amounts that do not add up (%j)', (customAmounts, problem) => {
    const outcome = computeSplit(bill({ mode: 'custom', total: '1200', customAmounts }))
    expect(outcome).toEqual({ ok: false, problems: [problem] })
  })

  it('names the item that nobody was assigned', () => {
    const outcome = computeSplit(
      bill({
        mode: 'itemized',
        items: [{ id: 'p', name: 'Pizza', amount: '600', portions: {} }],
      }),
    )
    expect(outcome).toEqual({ ok: false, problems: ['Choose who shared Pizza.'] })
  })

  it('splits items and charges with a per-friend breakdown', () => {
    const outcome = computeSplit(
      bill({
        mode: 'itemized',
        items: [
          { id: 'p', name: 'Pizza', amount: '600', portions: { alice: 1, bob: 1 } },
          { id: 'q', name: 'Pasta', amount: '300', portions: { carol: 1 } },
        ],
        adjustments: [{ id: 't', type: 'tip', label: 'Tip', allocation: 'equal', amount: '30' }],
      }),
    )
    if (!outcome.ok) throw new Error(outcome.problems.join())

    expect(outcome.total).toBe(93000)
    expect(outcome.rows[2]).toMatchObject({
      share: 31000,
      lines: [
        { label: 'Items', amount: 30000 },
        { label: 'Tip', amount: 1000 },
      ],
    })
  })
})
