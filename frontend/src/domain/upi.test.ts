import { describe, expect, it } from 'vitest'
import { toPaise } from './money'
import { buildUpiLink, isValidUpiId } from './upi'

describe('isValidUpiId', () => {
  it.each(['alice@okaxis', 'alice.k-1_2@oksbi', '9876543210@ybl', '  Alice@Paytm  '])(
    'accepts %s',
    (id) => {
      expect(isValidUpiId(id)).toBe(true)
    },
  )

  it.each(['', 'alice', '@okaxis', 'alice@', 'alice@@okaxis', 'al ice@okaxis', 'alice@ok.axis'])(
    'rejects %j',
    (id) => {
      expect(isValidUpiId(id)).toBe(false)
    },
  )
})

describe('buildUpiLink', () => {
  it('encodes the payee, exact amount in rupees, and note', () => {
    const link = buildUpiLink({
      payeeUpiId: ' Alice@OKAXIS ',
      payeeName: 'Alice K',
      amount: toPaise(39850),
      note: 'Dinner & drinks',
    })

    expect(link).toBe(
      'upi://pay?pa=alice@okaxis&pn=Alice%20K&am=398.50&cu=INR&tn=Dinner%20%26%20drinks',
    )
  })

  it('shortens long notes that UPI apps would reject', () => {
    const link = buildUpiLink({
      payeeUpiId: 'alice@okaxis',
      payeeName: 'Alice',
      amount: toPaise(100),
      note: 'x'.repeat(80),
    })

    expect(new URL(link).searchParams.get('tn')).toHaveLength(50)
  })

  it('refuses to build a link that could send money to the wrong place', () => {
    const request = { payeeName: 'Alice', note: 'Dinner' }
    expect(() => buildUpiLink({ ...request, payeeUpiId: 'alice', amount: toPaise(100) })).toThrow(
      'Invalid UPI ID',
    )
    expect(() =>
      buildUpiLink({ ...request, payeeUpiId: 'alice@okaxis', amount: toPaise(0) }),
    ).toThrow('more than')
  })
})
