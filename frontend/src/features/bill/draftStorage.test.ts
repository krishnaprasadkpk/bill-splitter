import { beforeEach, describe, expect, it } from 'vitest'
import { initialBillState } from './billReducer'
import { loadDraft, saveDraft } from './draftStorage'

describe('draftStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('restores a saved bill', () => {
    const state = { ...initialBillState, title: 'Dinner', friends: [{ id: 'a', name: 'Alice' }] }
    saveDraft(state)
    expect(loadDraft()).toEqual(state)
  })

  it('starts fresh when the saved data is missing, damaged, or from an unknown shape', () => {
    expect(loadDraft()).toBe(initialBillState)

    localStorage.setItem('bill-splitter:draft:v1', '{not json')
    expect(loadDraft()).toBe(initialBillState)

    localStorage.setItem('bill-splitter:draft:v1', JSON.stringify({ friends: 'nope' }))
    expect(loadDraft()).toBe(initialBillState)
  })
})
