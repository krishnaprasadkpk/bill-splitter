import { describe, expect, it } from 'vitest'
import { allocateByWeight } from './allocate'
import { toPaise } from './money'

describe('allocateByWeight', () => {
  it('gives the extra paisa to the earliest participant on a tie (₹100 / 3)', () => {
    expect(allocateByWeight(toPaise(10000), [1, 1, 1])).toEqual([3334, 3333, 3333])
  })

  it('splits by ratio (₹450 at 2:1)', () => {
    expect(allocateByWeight(toPaise(45000), [2, 1])).toEqual([30000, 15000])
  })

  it('gives leftover paise to the largest remainders, not the first index', () => {
    // Exact shares: 0.2, 0.6, 0.2 paise -> the middle participant gets the single paisa.
    expect(allocateByWeight(toPaise(1), [1, 3, 1])).toEqual([0, 1, 0])
  })

  it('allocates negative totals by magnitude', () => {
    expect(allocateByWeight(toPaise(-100), [1, 1, 1])).toEqual([-34, -33, -33])
  })

  it('gives nothing to zero weights', () => {
    expect(allocateByWeight(toPaise(500), [0, 1])).toEqual([0, 500])
  })

  it('always conserves the total exactly', () => {
    const weights = [7, 3, 11, 1, 5]
    for (const total of [0, 1, 99, 10007, 123456789]) {
      const shares = allocateByWeight(toPaise(total), weights)
      expect(shares.reduce((sum, share) => sum + share, 0)).toBe(total)
    }
  })

  it.each([[[]], [[0, 0]], [[1, -1]], [[1.5, 1]]])('rejects invalid weights %j', (weights) => {
    expect(() => allocateByWeight(toPaise(100), weights)).toThrow(RangeError)
  })
})
