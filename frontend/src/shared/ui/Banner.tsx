import type { ReactNode } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Banner.module.css'

interface BannerProps {
  tone: 'success' | 'warning' | 'danger' | 'info'
  children: ReactNode
  /** "alert" interrupts screen readers; "status" announces politely. */
  role?: 'alert' | 'status'
  className?: string | undefined
}

export function Banner({ tone, children, role, className }: BannerProps) {
  return (
    <div role={role} className={cx(styles.banner, styles[tone], className)}>
      {children}
    </div>
  )
}
