import type { SplitMode } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { Card } from '@/shared/ui/Card'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import { CustomSplit } from './CustomSplit'
import { ItemizedSplit } from './ItemizedSplit'
import styles from './SplitSection.module.css'

const MODES: { value: SplitMode; label: string; hint: string }[] = [
  { value: 'equal', label: 'Equally', hint: 'Everyone pays the same' },
  { value: 'custom', label: 'Custom amounts', hint: 'Type what each person pays' },
  { value: 'itemized', label: 'By items', hint: 'Pay for what you ate' },
]

export function SplitSection() {
  const { state, dispatch } = useBill()

  return (
    <Card title="Split">
      <fieldset className={styles.modes}>
        <legend>How do you want to split?</legend>
        {MODES.map((mode) => (
          <label key={mode.value} className={styles.option}>
            <input
              type="radio"
              name="split-mode"
              value={mode.value}
              checked={state.mode === mode.value}
              onChange={() => {
                dispatch({ type: 'modeChanged', mode: mode.value })
              }}
            />
            <span className={styles.optionText}>
              <strong>{mode.label}</strong>
              <small>{mode.hint}</small>
            </span>
          </label>
        ))}
      </fieldset>

      {state.mode !== 'itemized' && (
        <MoneyInput
          id="bill-total"
          label="Bill total (including tax and tip)"
          value={state.total}
          onChange={(total) => {
            dispatch({ type: 'totalChanged', total })
          }}
        />
      )}
      {state.mode === 'custom' && <CustomSplit />}
      {state.mode === 'itemized' && <ItemizedSplit />}
    </Card>
  )
}
