declare const paiseBrand: unique symbol

/**
 * An amount of Indian currency in integer paise (₹1 = 100 paise).
 * Branded so that a plain number (e.g. rupees) cannot be passed by accident.
 */
export type Paise = number & { readonly [paiseBrand]: true }

export function toPaise(value: number): Paise {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Paise must be a safe integer, received ${value}`)
  }
  return value as Paise
}

export const ZERO_PAISE = toPaise(0)

export function addPaise(...values: readonly Paise[]): Paise {
  return toPaise(values.reduce((sum, value) => sum + value, 0))
}

export function subtractPaise(a: Paise, b: Paise): Paise {
  return toPaise(a - b)
}

export function negatePaise(value: Paise): Paise {
  return toPaise(0 - value)
}

const RUPEE_INPUT = /^\d+(\.\d{1,2})?$/

/**
 * Parses user-entered rupees such as "1,200" or "99.5" into paise.
 * Returns null for empty, negative, malformed, or over-precise input.
 */
export function parseRupees(input: string): Paise | null {
  const normalized = input.trim().replaceAll(',', '')
  if (!RUPEE_INPUT.test(normalized)) {
    return null
  }
  const [whole = '0', fraction = ''] = normalized.split('.')
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(paise) ? toPaise(paise) : null
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
})

export function formatRupees(amount: Paise): string {
  return inrFormatter.format(amount / 100)
}

/** Formats paise as plain editable text, e.g. 50050 -> "500.50", without float rounding. */
export function toRupeeInput(amount: Paise): string {
  const sign = amount < 0 ? '-' : ''
  const absolute = Math.abs(amount)
  return `${sign}${String(Math.trunc(absolute / 100))}.${String(absolute % 100).padStart(2, '0')}`
}
