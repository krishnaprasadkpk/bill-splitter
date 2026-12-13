import type { AdjustmentDraft } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import type { AllocationRule } from '@/domain/itemized'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import styles from './AdjustmentEditor.module.css'

interface AdjustmentEditorProps {
  adjustment: AdjustmentDraft
}

export function AdjustmentEditor({ adjustment }: AdjustmentEditorProps) {
  const { dispatch } = useBill()
  const { id } = adjustment
  const isDiscount = adjustment.type === 'discount'

  return (
    <div className={styles.editor}>
      <MoneyInput
        id={`adjustment-${id}`}
        label={isDiscount ? `${adjustment.label} (subtracted)` : adjustment.label}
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
      <Button
        variant="link"
        danger
        aria-label={`Remove ${adjustment.label}`}
        onClick={() => {
          dispatch({ type: 'adjustmentRemoved', id })
        }}
      >
        Remove
      </Button>
    </div>
  )
}
