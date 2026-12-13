import { ADJUSTMENT_LABELS } from '@/features/bill/billReducer'
import { useBill } from '@/features/bill/useBill'
import type { AdjustmentType } from '@/domain/itemized'
import { ReceiptScanner } from '@/features/receipt-scan/ReceiptScanner'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { AdjustmentEditor } from './AdjustmentEditor'
import { ItemEditor } from './ItemEditor'
import styles from './ItemizedSplit.module.css'

const ADJUSTMENT_TYPES: AdjustmentType[] = ['tax', 'service-charge', 'tip', 'fee', 'discount']

export function ItemizedSplit() {
  const { state, dispatch } = useBill()

  return (
    <div className={styles.itemized}>
      <ReceiptScanner />
      <h3 className={styles.heading}>Items</h3>
      {state.friends.length === 0 && <Hint>Add friends first, then pick who had what.</Hint>}
      {state.items.map((item, index) => (
        <ItemEditor key={item.id} item={item} index={index} friends={state.friends} />
      ))}
      <Button
        variant="secondary"
        onClick={() => {
          dispatch({ type: 'itemAdded', id: crypto.randomUUID() })
        }}
      >
        + Add item
      </Button>

      <h3 className={styles.heading}>Taxes, charges and discounts</h3>
      {state.adjustments.map((adjustment) => (
        <AdjustmentEditor key={adjustment.id} adjustment={adjustment} />
      ))}
      <div className={styles.buttonRow}>
        {ADJUSTMENT_TYPES.map((type) => (
          <Button
            key={type}
            variant="secondary"
            size="small"
            onClick={() => {
              dispatch({ type: 'adjustmentAdded', id: crypto.randomUUID(), adjustmentType: type })
            }}
          >
            + {ADJUSTMENT_LABELS[type]}
          </Button>
        ))}
      </div>
    </div>
  )
}
