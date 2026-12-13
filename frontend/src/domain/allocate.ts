import { toPaise, type Paise } from './money'

/**
 * Splits `total` in proportion to integer `weights` using the largest-remainder method.
 *
 * Every participant first receives the whole paise of their exact share; leftover paise go to
 * the largest fractional remainders, ties broken by input order. The result always sums to
 * `total` exactly. Negative totals (e.g. discounts) are allocated by magnitude and negated.
 */
export function allocateByWeight(total: Paise, weights: readonly number[]): Paise[] {
  if (weights.length === 0) {
    throw new RangeError('At least one weight is required')
  }
  if (weights.some((weight) => !Number.isSafeInteger(weight) || weight < 0)) {
    throw new RangeError('Weights must be non-negative safe integers')
  }
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  if (weightSum === 0) {
    throw new RangeError('At least one weight must be positive')
  }

  // BigInt keeps total * weight exact even for very large bills.
  const magnitude = BigInt(Math.abs(total))
  const divisor = BigInt(weightSum)
  const parts = weights.map((weight, index) => {
    const numerator = magnitude * BigInt(weight)
    return { index, base: numerator / divisor, remainder: numerator % divisor }
  })

  let leftover = magnitude - parts.reduce((sum, part) => sum + part.base, 0n)
  const byRemainder = [...parts].sort((a, b) =>
    a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1,
  )
  const shares = parts.map((part) => part.base)
  for (const part of byRemainder) {
    if (leftover === 0n) break
    shares[part.index] = part.base + 1n
    leftover -= 1n
  }

  const sign = total < 0 ? -1 : 1
  return shares.map((share) => toPaise(sign * Number(share)))
}
