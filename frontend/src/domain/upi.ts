import { toRupeeInput, type Paise } from './money'

// handle@provider, e.g. "alice.k@okaxis" or "9876543210@ybl". This checks the format only; it
// cannot tell whether the ID exists, so the UPI app must still show who will receive the money.
const UPI_ID = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z][a-z0-9]{1,63}$/i

// UPI apps truncate or reject long names and notes.
const MAX_TEXT_LENGTH = 50

export function normalizeUpiId(input: string): string {
  return input.trim().toLowerCase()
}

export function isValidUpiId(input: string): boolean {
  return UPI_ID.test(normalizeUpiId(input))
}

export interface UpiPaymentRequest {
  payeeUpiId: string
  payeeName: string
  amount: Paise
  note: string
}

/**
 * Builds a standard UPI payment link (also the content of a payment QR code). Opening it hands
 * the payment to a UPI app, where the sender checks the details and enters their PIN; this app
 * never learns whether the payment went through.
 */
export function buildUpiLink({ payeeUpiId, payeeName, amount, note }: UpiPaymentRequest): string {
  if (!isValidUpiId(payeeUpiId)) throw new Error('Invalid UPI ID')
  if (amount <= 0) throw new Error('UPI amount must be more than ₹0')

  const params = [
    // The validated ID only contains URL-safe characters; some apps reject an encoded "@".
    `pa=${normalizeUpiId(payeeUpiId)}`,
    `pn=${encodeText(payeeName)}`,
    `am=${toRupeeInput(amount)}`,
    'cu=INR',
    `tn=${encodeText(note)}`,
  ]
  return `upi://pay?${params.join('&')}`
}

// encodeURIComponent writes spaces as %20; "+" (form encoding) shows up literally in some apps.
function encodeText(text: string): string {
  return encodeURIComponent(text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LENGTH))
}
