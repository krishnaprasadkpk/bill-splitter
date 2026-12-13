import type { CSSProperties } from 'react'
import { avatarColour, initials } from '@/shared/lib/avatar'
import { cx } from '@/shared/lib/cx'
import styles from './Avatar.module.css'

export interface AvatarPerson {
  id: string
  name: string
}

/** Decorative: the person's name is always shown or announced next to it. */
export function Avatar({
  person,
  className,
}: {
  person: AvatarPerson
  className?: string | undefined
}) {
  return (
    <span
      className={cx(styles.avatar, className)}
      style={{ '--avatar-bg': avatarColour(person.id) } as CSSProperties}
      aria-hidden="true"
    >
      {initials(person.name)}
    </span>
  )
}

interface AvatarStackProps {
  people: readonly AvatarPerson[]
  max?: number
  /** Accessible summary, e.g. "Alice, Bob and Carol". */
  label?: string
}

export function AvatarStack({ people, max = 4, label }: AvatarStackProps) {
  const shown = people.length > max ? people.slice(0, max - 1) : people
  const hidden = people.length - shown.length

  return (
    <span className={styles.stack} role={label ? 'img' : undefined} aria-label={label}>
      {shown.map((person) => (
        <Avatar key={person.id} person={person} className={styles.stacked} />
      ))}
      {hidden > 0 && (
        <span className={cx(styles.avatar, styles.stacked, styles.more)} aria-hidden="true">
          +{hidden}
        </span>
      )}
    </span>
  )
}
