import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useBill } from '@/features/bill/useBill'
import { cx } from '@/shared/lib/cx'
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Logo } from '@/shared/ui/Logo'
import { previousPath, stepsFor, type StepId } from './steps'
import styles from './StepLayout.module.css'

interface StepLayoutProps {
  step: StepId
  title: string
  subtitle?: ReactNode
  /** Extra context after the step number, e.g. "Paid by Alice". */
  context?: string | undefined
  /** Where the back arrow goes; defaults to the previous step. */
  backTo?: string
  children: ReactNode
  /** Desktop-only side column (live split, large QR). Phones show it inline instead. */
  aside?: ReactNode
  /** Primary action area, sticky at the bottom on phones. */
  actions?: ReactNode
}

export function StepLayout({
  step,
  title,
  subtitle,
  context,
  backTo,
  children,
  aside,
  actions,
}: StepLayoutProps) {
  const { state } = useBill()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const steps = stepsFor(state.mode)
  const index = steps.findIndex((entry) => entry.id === step)
  const eyebrow = [
    state.title.trim(),
    `Step ${String(index + 1)} of ${String(steps.length)}`,
    context,
  ]
    .filter(Boolean)
    .join(' · ')
  const showAside = isDesktop && aside !== undefined && aside !== null && aside !== false

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link
          className={styles.back}
          to={backTo ?? previousPath(state.mode, step)}
          aria-label="Back"
        >
          <ChevronLeft aria-hidden="true" />
        </Link>
        <Link className={styles.wordmark} to="/">
          <Logo />
        </Link>
        <nav className={styles.stepper} aria-label="Steps">
          <ol>
            {steps.map((entry, position) => (
              <li key={entry.id}>
                <Link
                  to={entry.path}
                  aria-current={position === index ? 'step' : undefined}
                  className={cx(position === index && styles.current)}
                >
                  {position + 1} {entry.label}
                  {position < index && <span aria-label="done"> ✓</span>}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      <main className={cx(styles.main, showAside && styles.withAside)}>
        <div className={styles.content}>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {children}
          {actions}
        </div>
        {showAside && <aside className={styles.aside}>{aside}</aside>}
      </main>
    </div>
  )
}
