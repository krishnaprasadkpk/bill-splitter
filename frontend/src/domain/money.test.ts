import { describe, expect, it } from 'vitest'
import { formatRupees, parseRupees, toPaise, toRupeeInput } from './money'

describe('parseRupees', () => {
  it.each([
    ['1200', 120000],
    ['1,200', 120000],
    ['99.5', 9950],
    ['0.01', 1],
    [' 42.10 ', 4210],
    ['0', 0],
  ])('parses %j as %i paise', (input, expected) => {
    expect(parseRupees(input)).toBe(expected)
  })

  it.each(['', '  ', '-5', '1.234', 'abc', '1.', '.5', '1e3', '12.3.4'])('rejects %j', (input) => {
    expect(parseRupees(input)).toBeNull()
  })
})

describe('formatRupees', () => {
  it('formats paise as Indian rupees with lakh grouping', () => {
    expect(formatRupees(toPaise(12345678))).toBe('₹1,23,456.78')
  })
})

describe('toRupeeInput', () => {
  it.each([
    [50050, '500.50'],
    [5, '0.05'],
    [0, '0.00'],
    [-1250, '-12.50'],
  ])('formats %i paise as %j', (paise, expected) => {
    expect(toRupeeInput(toPaise(paise))).toBe(expected)
  })

  it('round-trips through parseRupees', () => {
    expect(parseRupees(toRupeeInput(toPaise(123456)))).toBe(123456)
  })
})

describe('toPaise', () => {
  it('rejects fractional paise', () => {
    expect(() => toPaise(10.5)).toThrow(RangeError)
  })
})
