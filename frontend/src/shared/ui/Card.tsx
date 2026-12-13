import { useId, type ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps {
  /** When set, the card becomes a labelled landmark region with this heading. */
  title?: string
  children: ReactNode
}

export function Card({ title, children }: CardProps) {
  const headingId = useId()

  if (!title) {
    return <div className={styles.card}>{children}</div>
  }

  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      {children}
    </section>
  )
}
