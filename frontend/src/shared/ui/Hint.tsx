import type { ReactNode } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Hint.module.css'

export function Hint({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx(styles.hint, className)}>{children}</p>
}
