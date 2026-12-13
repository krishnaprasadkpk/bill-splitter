import { describe, expect, it } from 'vitest'
import { toPaise } from '@/domain/money'
import { billReducer, initialBillState } from './billReducer'
import type { BillState } from './billTypes'

function withFriends(...names: string[]): BillState {
  return names.reduce(
    (state, name) => billReducer(state, { type: 'friendAdded', id: name.toLowerCase(), name }),
    initialBillState,
  )
}

describe('billReducer', () => {
  it('appends scanned receipt lines and switches to the item split', () => {
    let state = billReducer(initialBillState, { type: 'itemAdded', id: 'typed' })
    state = billReducer(state, {
      type: 'receiptImported',
      items: [{ id: 'naan', name: 'Naan', amount: '40.00' }],
      adjustments: [{ id: 'gst', type: 'tax', label: 'CGST', amount: '2.00' }],
    })

    expect(state.mode).toBe('itemized')
    expect(state.items.map((item) => item.id)).toEqual(['typed', 'naan'])
    expect(state.items[1]).toEqual({ id: 'naan', name: 'Naan', amount: '40.00', portions: {} })
    expect(state.adjustments).toEqual([
      { id: 'gst', type: 'tax', label: 'CGST', amount: '2.00', allocation: 'equal' },
    ])
  })

  it('makes the first friend the payer by default', () => {
    const state = withFriends('Alice', 'Bob')
    expect(state.payerId).toBe('alice')
  })

  it('removes every reference to a removed friend', () => {
    let state = withFriends('Alice', 'Bob')
    state = billReducer(state, { type: 'customAmountChanged', friendId: 'alice', amount: '100' })
    state = billReducer(state, { type: 'itemAdded', id: 'pizza' })
    state = billReducer(state, {
      type: 'itemPortionsChanged',
      itemId: 'pizza',
      friendId: 'alice',
      portions: 2,
    })

    state = billReducer(state, { type: 'friendRemoved', id: 'alice' })

    expect(state.friends.map((friend) => friend.id)).toEqual(['bob'])
    expect(state.payerId).toBeNull()
    expect(state.customAmounts).toEqual({})
    expect(state.items[0]?.portions).toEqual({})
  })

  it('removes a friend from an item when portions drop to zero', () => {
    let state = billReducer(withFriends('Alice'), { type: 'itemAdded', id: 'tea' })
    state = billReducer(state, {
      type: 'itemPortionsChanged',
      itemId: 'tea',
      friendId: 'alice',
      portions: 1,
    })
    state = billReducer(state, {
      type: 'itemPortionsChanged',
      itemId: 'tea',
      friendId: 'alice',
      portions: 0,
    })
    expect(state.items[0]?.portions).toEqual({})
  })

  it('adds adjustments with default labels and allocation rules', () => {
    let state = billReducer(initialBillState, {
      type: 'adjustmentAdded',
      id: 'a',
      adjustmentType: 'tax',
    })
    state = billReducer(state, { type: 'adjustmentAdded', id: 'b', adjustmentType: 'tip' })

    expect(state.adjustments).toEqual([
      { id: 'a', type: 'tax', label: 'GST', allocation: 'equal', amount: '' },
      { id: 'b', type: 'tip', label: 'Tip', allocation: 'equal', amount: '' },
    ])
  })

  it('stores the UPI ID on the friend', () => {
    const state = billReducer(withFriends('Alice'), {
      type: 'friendUpiIdChanged',
      id: 'alice',
      upiId: 'alice@okaxis',
    })
    expect(state.friends[0]?.upiId).toBe('alice@okaxis')
  })

  it('marks and undoes received payments', () => {
    let state = billReducer(withFriends('Alice', 'Bob'), {
      type: 'paymentReceived',
      friendId: 'bob',
      amount: toPaise(40000),
    })
    expect(state.receivedPayments).toEqual({ bob: 40000 })

    state = billReducer(state, { type: 'paymentUndone', friendId: 'bob' })
    expect(state.receivedPayments).toEqual({})
  })

  it('clears received payments only when the payer actually changes', () => {
    const marked = billReducer(withFriends('Alice', 'Bob', 'Carol'), {
      type: 'paymentReceived',
      friendId: 'bob',
      amount: toPaise(40000),
    })

    expect(billReducer(marked, { type: 'payerSelected', id: 'alice' })).toBe(marked)
    expect(billReducer(marked, { type: 'payerSelected', id: 'carol' }).receivedPayments).toEqual({})
  })

  it('drops a removed friend’s payment, or all payments when the payer leaves', () => {
    let state = withFriends('Alice', 'Bob', 'Carol')
    state = billReducer(state, { type: 'paymentReceived', friendId: 'bob', amount: toPaise(100) })
    state = billReducer(state, { type: 'paymentReceived', friendId: 'carol', amount: toPaise(200) })

    const withoutBob = billReducer(state, { type: 'friendRemoved', id: 'bob' })
    expect(withoutBob.receivedPayments).toEqual({ carol: 200 })

    const withoutPayer = billReducer(state, { type: 'friendRemoved', id: 'alice' })
    expect(withoutPayer.receivedPayments).toEqual({})
  })

  it('starts a fresh bill in the chosen split mode', () => {
    const state = billReducer(withFriends('Alice'), { type: 'billReset', mode: 'itemized' })
    expect(state).toEqual({ ...initialBillState, mode: 'itemized' })
  })

  it('never mutates the previous state', () => {
    const before = withFriends('Alice')
    const snapshot = structuredClone(before)
    billReducer(before, { type: 'friendAdded', id: 'bob', name: 'Bob' })
    expect(before).toEqual(snapshot)
  })
})
