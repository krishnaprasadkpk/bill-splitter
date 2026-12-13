import type { CSSProperties } from 'react'
import styles from './ProgressBar.module.css'

interface ProgressBarProps {
  value: number
  max: number
  /** Names the bar for screen readers; the visible label sits above it. */
  label: string
}

export function ProgressBar({ value, max, label }: ProgressBarProps) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0
  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
    >
      <div className={styles.fill} style={{ '--ratio': ratio } as CSSProperties} />
    </div>
  )
}
