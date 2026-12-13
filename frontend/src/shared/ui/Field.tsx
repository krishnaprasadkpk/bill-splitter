import type { ReactNode } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Field.module.css'

interface FieldProps {
  label: string
  htmlFor: string
  children: ReactNode
  className?: string | undefined
}

/** A label stacked above its form control. */
export function Field({ label, htmlFor, children, className }: FieldProps) {
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  )
}
