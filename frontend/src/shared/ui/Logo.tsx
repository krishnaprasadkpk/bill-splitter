import { Divide } from 'lucide-react'
import styles from './Logo.module.css'

export function Logo() {
  return (
    <span className={styles.logo}>
      <span className={styles.mark} aria-hidden="true">
        <Divide size={22} strokeWidth={2.5} />
      </span>
      Bill Splitter
    </span>
  )
}
