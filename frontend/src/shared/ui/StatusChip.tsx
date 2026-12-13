import type { ReactNode } from 'react'
import styles from './StatusChip.module.css'

export type StatusTone = 'success' | 'warning' | 'neutral'

interface StatusChipProps {
  tone: StatusTone
  /** Always paired with the text so status never relies on colour alone. */
  icon: string
  children: ReactNode
}

export function StatusChip({ tone, icon, children }: StatusChipProps) {
  return (
    <span className={`${styles.chip} ${styles[tone]}`}>
      <span aria-hidden="true">{icon}</span>
      {children}
    </span>
  )
}
