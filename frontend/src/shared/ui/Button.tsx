import type { ButtonHTMLAttributes } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'onAccent' | 'secondary' | 'text' | 'dashed'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  danger?: boolean
}

/** Defaults to type="button" so it never submits a surrounding form by accident. */
export function Button({
  variant = 'primary',
  danger = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.button, styles[variant], danger && styles.danger, className)}
      {...props}
    />
  )
}
