import { toPaise, type Paise } from '@/domain/money'
import type { ParsedReceipt, ReceiptLine, ReceiptLineKind } from './parseReceipt'

const API_URL: string = import.meta.env.VITE_API_URL ?? ''

const LINE_KINDS: readonly ReceiptLineKind[] = [
  'item',
  'tax',
  'service-charge',
  'discount',
  'tip',
  'fee',
]

/** The server read the photo and says it is not a bill, so retrying offline will not help. */
export class NotABillError extends Error {
  constructor() {
    super('This photo does not look like a bill.')
    this.name = 'NotABillError'
  }
}

/** Sends the cropped bill photo to the API, which reads it with an AI model. */
export async function scanWithAi(photo: Blob, signal: AbortSignal): Promise<ParsedReceipt> {
  const body = new FormData()
  body.append('photo', photo, 'bill.jpg')
  const response = await fetch(`${API_URL}/api/receipts/scan`, { method: 'POST', body, signal })
  if (response.status === 422) throw new NotABillError()
  if (!response.ok) throw new Error(`AI scan failed with status ${String(response.status)}`)
  return toParsedReceipt(await response.json())
}

function toParsedReceipt(data: unknown): ParsedReceipt {
  if (!isRecord(data) || !Array.isArray(data.lines)) throw new Error('Unexpected scan response')
  const total = data.total
  return {
    lines: data.lines.map(toReceiptLine),
    total: total === null ? null : readAmount(total),
  }
}

function toReceiptLine(data: unknown): ReceiptLine {
  if (
    !isRecord(data) ||
    !LINE_KINDS.includes(data.kind as ReceiptLineKind) ||
    typeof data.label !== 'string'
  ) {
    throw new Error('Unexpected scan line')
  }
  return { kind: data.kind as ReceiptLineKind, label: data.label, amount: readAmount(data.amount) }
}

function readAmount(value: unknown): Paise {
  if (typeof value !== 'number' || value <= 0) throw new Error('Unexpected scan amount')
  return toPaise(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
