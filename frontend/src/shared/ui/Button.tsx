import type { ButtonHTMLAttributes } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Button.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'link'
  size?: 'medium' | 'small'
  danger?: boolean
}

/** Defaults to type="button" so it never submits a surrounding form by accident. */
export function Button({
  variant = 'primary',
  size = 'medium',
  danger = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        styles[variant],
        size === 'small' && styles.small,
        danger && styles.danger,
        className,
      )}
      {...props}
    />
  )
}
