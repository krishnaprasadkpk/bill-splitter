import { useState } from 'react'
import { ADJUSTMENT_LABELS } from '@/features/bill/billReducer'
import {
  addPaise,
  formatRupees,
  negatePaise,
  parseRupees,
  subtractPaise,
  type Paise,
} from '@/domain/money'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import type { ReceiptLineKind } from './parseReceipt'
import styles from './ReceiptReview.module.css'
import { createId } from '@/shared/lib/createId'

export interface ReviewRow {
  id: string
  kind: ReceiptLineKind
  label: string
  amount: string
  included: boolean
}

const KIND_LABELS: Readonly<Record<ReceiptLineKind, string>> = {
  item: 'Item',
  ...ADJUSTMENT_LABELS,
}
const KINDS = Object.keys(KIND_LABELS) as ReceiptLineKind[]

interface ReceiptReviewProps {
  initialRows: ReviewRow[]
  receiptTotal: Paise | null
  imageUrl: string | null
  /** True when the AI reader was unavailable and the less accurate offline reader was used. */
  readOffline: boolean
  onConfirm: (rows: ReviewRow[]) => void
  onCancel: () => void
}

/** Lets the user correct what OCR read before anything is added to the bill. */
export function ReceiptReview({
  initialRows,
  receiptTotal,
  imageUrl,
  readOffline,
  onConfirm,
  onCancel,
}: ReceiptReviewProps) {
  const [rows, setRows] = useState(initialRows)
  const included = rows.filter((row) => row.included)
  const check = checkRows(included)

  function updateRow(id: string, changes: Partial<ReviewRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  }

  return (
    <section className={styles.review} aria-labelledby="receipt-review-title">
      <h2 id="receipt-review-title" className={styles.title}>
        Check the lines
      </h2>
      <Hint>
        Fix any misread names or prices, untick lines that are not part of the bill, then add them.
      </Hint>

      <Banner
        tone={
          !check.ok
            ? 'warning'
            : receiptTotal === null
              ? 'info'
              : check.total === receiptTotal
                ? 'success'
                : 'warning'
        }
        role="status"
      >
        {!check.ok
          ? check.problem
          : receiptTotal === null
            ? `Scanned lines add up to ${formatRupees(check.total)}.`
            : check.total === receiptTotal
              ? `✓ Matches the bill total of ${formatRupees(receiptTotal)}`
              : `⚠ Lines add up to ${formatRupees(check.total)}, but the bill says ${formatRupees(receiptTotal)} (difference ${formatRupees(absolute(subtractPaise(receiptTotal, check.total)))}). Look for missed or misread lines.`}
      </Banner>
      {readOffline && (
        <Banner tone="warning" role="alert">
          The AI reader was busy, so this was read offline and probably has mistakes. Check every
          line, or cancel and scan again in a minute.
        </Banner>
      )}

      {rows.length === 0 && (
        <p role="status">
          No prices were found. Try a sharper, well-lit photo taken straight on, or add the lines
          yourself.
        </p>
      )}

      <ol className={styles.rows}>
        {rows.map((row, index) => {
          const line = `line ${String(index + 1)}`
          return (
            <li key={row.id} className={styles.row} data-excluded={!row.included || undefined}>
              <label className={styles.include}>
                <input
                  type="checkbox"
                  aria-label={`Include ${line}`}
                  checked={row.included}
                  onChange={(event) => {
                    updateRow(row.id, { included: event.target.checked })
                  }}
                />
              </label>
              <input
                className={styles.name}
                aria-label={`Name of ${line}`}
                value={row.label}
                onChange={(event) => {
                  updateRow(row.id, { label: event.target.value })
                }}
              />
              <select
                aria-label={`Type of ${line}`}
                value={row.kind}
                onChange={(event) => {
                  updateRow(row.id, { kind: event.target.value as ReceiptLineKind })
                }}
              >
                {KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {KIND_LABELS[kind]}
                  </option>
                ))}
              </select>
              <input
                className={styles.amount}
                aria-label={`Price of ${line}`}
                inputMode="decimal"
                value={row.amount}
                onChange={(event) => {
                  updateRow(row.id, { amount: event.target.value })
                }}
              />
            </li>
          )
        })}
      </ol>

      <Button
        variant="text"
        onClick={() => {
          setRows((current) => [
            ...current,
            { id: createId(), kind: 'item', label: '', amount: '', included: true },
          ])
        }}
      >
        + Add a missed line
      </Button>

      {imageUrl && (
        <details className={styles.photoToggle}>
          <summary>Show photo</summary>
          <img className={styles.photo} src={imageUrl} alt="The scanned bill" />
        </details>
      )}

      <ActionBar>
        <Button
          disabled={!check.ok || included.length === 0}
          onClick={() => {
            onConfirm(included)
          }}
        >
          Add {included.length} {included.length === 1 ? 'line' : 'lines'} to the bill
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </ActionBar>
    </section>
  )
}

type RowCheck = { ok: true; total: Paise } | { ok: false; problem: string }

function checkRows(rows: readonly ReviewRow[]): RowCheck {
  const signed: Paise[] = []
  for (const [index, row] of rows.entries()) {
    const amount = parseRupees(row.amount)
    if (amount === null) {
      const name = row.label.trim() || `line ${String(index + 1)}`
      return { ok: false, problem: `Enter a valid price for ${name}.` }
    }
    signed.push(row.kind === 'discount' ? negatePaise(amount) : amount)
  }
  return { ok: true, total: addPaise(...signed) }
}

function absolute(amount: Paise): Paise {
  return amount < 0 ? negatePaise(amount) : amount
}
