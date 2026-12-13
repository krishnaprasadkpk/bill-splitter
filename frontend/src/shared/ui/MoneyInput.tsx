import { Field } from './Field'
import styles from './MoneyInput.module.css'

interface MoneyInputProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}

export function MoneyInput({ id, label, value, onChange }: MoneyInputProps) {
  return (
    <Field label={label} htmlFor={id}>
      <div className={styles.control}>
        <span className={styles.symbol} aria-hidden="true">
          ₹
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
          }}
        />
      </div>
    </Field>
  )
}
