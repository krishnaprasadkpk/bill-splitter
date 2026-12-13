import type { CSSProperties, InputHTMLAttributes, ReactNode } from 'react'
import { avatarColour } from '@/shared/lib/avatar'
import { cx } from '@/shared/lib/cx'
import styles from './ChoiceChip.module.css'

interface ChoiceChipProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type: 'checkbox' | 'radio'
  children: ReactNode
  /** Fill the selected chip with this person's avatar colour; otherwise use the soft accent. */
  personId?: string
}

/**
 * A pill-shaped checkbox or radio. A real input keeps keyboard and screen reader behaviour, and
 * the "✓" prefix shows selection without relying on colour.
 */
export function ChoiceChip({
  type,
  children,
  personId,
  className,
  ...inputProps
}: ChoiceChipProps) {
  return (
    <label
      className={cx(styles.chip, personId ? styles.person : styles.choice, className)}
      style={personId ? ({ '--chip-colour': avatarColour(personId) } as CSSProperties) : undefined}
    >
      <input type={type} className="visually-hidden" {...inputProps} />
      <span className={styles.tick} aria-hidden="true">
        ✓
      </span>
      {children}
    </label>
  )
}
