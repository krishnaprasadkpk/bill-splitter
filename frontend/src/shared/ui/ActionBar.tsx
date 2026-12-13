import type { ReactNode } from 'react'
import styles from './ActionBar.module.css'

/** Holds the screen's primary action: sticky at the bottom on phones, inline on desktop. */
export function ActionBar({ children }: { children: ReactNode }) {
  return <div className={styles.bar}>{children}</div>
}
