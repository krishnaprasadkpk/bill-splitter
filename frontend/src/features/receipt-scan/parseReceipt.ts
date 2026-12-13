import type { AdjustmentType } from '@/domain/itemized'
import { toPaise, type Paise } from '@/domain/money'

export type ReceiptLineKind = 'item' | AdjustmentType

export interface ReceiptLine {
  kind: ReceiptLineKind
  label: string
  /** Always positive; discounts are subtracted later based on `kind`. */
  amount: Paise
}

export interface ParsedReceipt {
  lines: ReceiptLine[]
  /** The grand total printed on the receipt, used to check the scan. */
  total: Paise | null
}

// Optional minus/currency, digits with optional grouping, optional 1-2 decimals, then an optional
// "/-" (common on Indian bills, e.g. "374.00/-") or a trailing "-"/"CR".
const TRAILING_AMOUNT =
  /(-)?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:\.(\d{1,2}))?\s*(?:\/-|(-|cr))?\s*$/i

const SKIP =
  /\b(gstin|gst\s*no|invoice|bill\s*no|receipt\s*no|order\s*no|kot|table|date|time|phone|ph|mob(ile)?|tel|fssai|cashier|waiter|steward|pax|thank|visit|cash|card|upi|paytm|gpay|phonepe|tender(ed)?|change|balance|paid|payment|hsn|sac)\b|\btot(al)?\.?\s*(qty|quantity|items?)/i
const SUBTOTAL = /sub\s*-?\s*total|item\s*total|gross\s*(amount|total)/i
const TOTAL =
  /grand\s*total|net\s*(amount|total|payable)|total\s*(amount|payable|due)|amount\s*payable|bill\s*amount|^total\b/i
const DISCOUNT = /\b(discount|disc\.?|less|offer|coupon|promo|savings?)\b/i
const TAX = /gst|\bvat\b|\btax\b|\bcess\b/i
const SERVICE = /service/i
const TIP = /\b(tip|gratuity)\b/i
const FEE = /delivery|packing|packaging|container|platform|convenience|cover\s*charge|handling/i
const ROUND_OFF = /round/i

/** Largest believable line amount (₹10 lakh); bigger numbers are usually phone or bill numbers. */
const MAX_LINE_PAISE = 100_000_000

/**
 * Turns OCR text from a restaurant receipt into item and charge lines.
 *
 * Receipts put the line total at the end of each row, so every row is read as
 * "label ... amount" and then classified by keywords. The result is a best guess that the user
 * must review before it is added to the bill.
 */
export function parseReceipt(text: string): ParsedReceipt {
  const lines: ReceiptLine[] = []
  let total: Paise | null = null

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim()
    const match = TRAILING_AMOUNT.exec(line)
    if (!match) continue

    const amount = parseAmount(match[2] ?? '', match[3])
    if (amount === null || amount === 0 || amount > MAX_LINE_PAISE) continue

    const label = cleanLabel(line.slice(0, match.index))
    if (!/\p{L}{2}/u.test(label) || SKIP.test(label) || SUBTOTAL.test(label)) continue

    if (TOTAL.test(label)) {
      // Later totals (e.g. "Grand Total" after "Total") are the final amount.
      total = amount
      continue
    }

    const isNegative = match[1] !== undefined || match[4] !== undefined
    lines.push({ kind: classify(label, isNegative), label, amount })
  }

  return { lines, total }
}

function parseAmount(digits: string, decimals: string | undefined): Paise | null {
  let whole = digits
  let fraction = decimals ?? ''
  // Some receipts print "250,00"; Indian digit grouping always ends in 3 digits, never 2.
  if (decimals === undefined && /^\d+,\d{2}$/.test(digits)) {
    const [wholePart = '', fractionPart = ''] = digits.split(',')
    whole = wholePart
    fraction = fractionPart
  }
  const rupees = Number(whole.replaceAll(',', ''))
  if (!Number.isSafeInteger(rupees)) return null
  return toPaise(rupees * 100 + Number(fraction.padEnd(2, '0')))
}

function cleanLabel(text: string): string {
  let label = text.trim()
  // Drop trailing quantity/rate columns such as "2 250.00" or "x 2".
  let previous = ''
  while (previous !== label) {
    previous = label
    label = label.replace(/\s*(?:[x×@]\s*)?\d[\d,]*(?:\.\d+)?\s*[x×]?$/i, '').trim()
  }
  return label
    .replace(/^\d{1,3}[.)]?\s+/, '') // serial number
    .replace(/^[^\p{L}\d(]+|[^\p{L}\d)%]+$/gu, '') // stray OCR symbols such as "|" or ":"
    .trim()
}

function classify(label: string, isNegative: boolean): ReceiptLineKind {
  if (ROUND_OFF.test(label)) return isNegative ? 'discount' : 'fee'
  if (isNegative || DISCOUNT.test(label)) return 'discount'
  if (TAX.test(label)) return 'tax'
  if (SERVICE.test(label)) return 'service-charge'
  if (TIP.test(label)) return 'tip'
  if (FEE.test(label)) return 'fee'
  return 'item'
}
