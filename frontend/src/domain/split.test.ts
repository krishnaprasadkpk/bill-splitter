import { describe, expect, it } from 'vitest'
import { toPaise } from './money'
import { customSplitDifference, reimbursementsToPayer, splitEqually } from './split'

describe('splitEqually', () => {
  it('splits ₹1,200 among four friends as ₹300 each', () => {
    const shares = splitEqually(toPaise(120000), ['alice', 'bob', 'carol', 'dave'])
    expect(shares.map((share) => share.amount)).toEqual([30000, 30000, 30000, 30000])
  })

  it('handles a single participant', () => {
    expect(splitEqually(toPaise(999), ['alice'])).toEqual([{ participantId: 'alice', amount: 999 }])
  })
})

describe('customSplitDifference', () => {
  const total = toPaise(120000)

  it('is zero when custom amounts reconcile', () => {
    const amounts = [
      { participantId: 'alice', amount: toPaise(70000) },
      { participantId: 'bob', amount: toPaise(50000) },
    ]
    expect(customSplitDifference(total, amounts)).toBe(0)
  })

  it('is negative when over-assigned', () => {
    const amounts = [{ participantId: 'alice', amount: toPaise(130000) }]
    expect(customSplitDifference(total, amounts)).toBe(-10000)
  })
})

describe('reimbursementsToPayer', () => {
  it('excludes the payer and zero shares', () => {
    const shares = splitEqually(toPaise(120000), ['alice', 'bob', 'carol', 'dave'])
    const withZero = [...shares, { participantId: 'eve', amount: toPaise(0) }]

    expect(reimbursementsToPayer(withZero, 'alice')).toEqual([
      { from: 'bob', to: 'alice', amount: 30000 },
      { from: 'carol', to: 'alice', amount: 30000 },
      { from: 'dave', to: 'alice', amount: 30000 },
    ])
  })
})
