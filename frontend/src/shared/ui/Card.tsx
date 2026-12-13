import type { HTMLAttributes } from 'react'
import { cx } from '@/shared/lib/cx'
import styles from './Card.module.css'

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'li' | 'article'
  tone?: 'default' | 'neutral' | 'warning' | 'accent'
}

/** A bordered surface. No shadows: elevation is shown with an outline only. */
export function Card({ as: Element = 'div', tone = 'default', className, ...props }: CardProps) {
  return <Element className={cx(styles.card, styles[tone], className)} {...props} />
}
