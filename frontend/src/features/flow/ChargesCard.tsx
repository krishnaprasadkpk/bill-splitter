import { X } from 'lucide-react'
import { ADJUSTMENT_LABELS } from '@/features/bill/billReducer'
import { useBill } from '@/features/bill/useBill'
import type { AdjustmentType, AllocationRule } from '@/domain/itemized'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Field } from '@/shared/ui/Field'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import styles from './flow.module.css'
import { createId } from '@/shared/lib/createId'

const ADJUSTMENT_TYPES: AdjustmentType[] = ['tax', 'service-charge', 'tip', 'fee', 'discount']

/** GST, service charge, tips, fees and discounts, each shared by item cost or equally. */
export function ChargesCard() {
  const { state, dispatch } = useBill()

  return (
    <Card as="section" aria-labelledby="charges-title">
      <h2 id="charges-title" className={styles.cardTitle}>
        Taxes and charges
      </h2>
      {state.adjustments.length > 0 && (
        <ul className={styles.list}>
          {state.adjustments.map((adjustment) => {
            const { id, label } = adjustment
            return (
              <li key={id} className={styles.chargeRow}>
                <MoneyInput
                  id={`adjustment-${id}`}
                  label={adjustment.type === 'discount' ? `${label} (subtracted)` : label}
                  value={adjustment.amount}
                  onChange={(amount) => {
                    dispatch({ type: 'adjustmentChanged', id, changes: { amount } })
                  }}
                />
                <Field label="Split" htmlFor={`allocation-${id}`}>
                  <select
                    id={`allocation-${id}`}
                    value={adjustment.allocation}
                    onChange={(event) => {
                      dispatch({
                        type: 'adjustmentChanged',
                        id,
                        changes: { allocation: event.target.value as AllocationRule },
                      })
                    }}
                  >
                    <option value="proportional">By item cost</option>
                    <option value="equal">Equally</option>
                  </select>
                </Field>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Remove ${label}`}
                  onClick={() => {
                    dispatch({ type: 'adjustmentRemoved', id })
                  }}
                >
                  <X aria-hidden="true" size={20} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className={styles.chips}>
        {ADJUSTMENT_TYPES.map((type) => (
          <Button
            key={type}
            variant="secondary"
            onClick={() => {
              dispatch({ type: 'adjustmentAdded', id: createId(), adjustmentType: type })
            }}
          >
            + {ADJUSTMENT_LABELS[type]}
          </Button>
        ))}
      </div>
    </Card>
  )
}
