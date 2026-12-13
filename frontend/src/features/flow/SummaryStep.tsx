import { Link, useNavigate } from 'react-router'
import { computeSplit, type SummaryRow } from '@/features/bill/computeSplit'
import { useBill } from '@/features/bill/useBill'
import { formatRupees } from '@/domain/money'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Avatar } from '@/shared/ui/Avatar'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { previousPath, PATHS } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'

export function SummaryStep() {
  const { state } = useBill()
  const navigate = useNavigate()
  const outcome = computeSplit(state)

  if (!outcome.ok) {
    return (
      <StepLayout step="split" title="Almost there">
        <Banner tone="warning" role="alert">
          <p>Fix these to see the split:</p>
          <ul className={styles.problems}>
            {outcome.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Banner>
        <Link to={previousPath(state.mode, 'split')} className={styles.inlineLink}>
          Go back and fix it
        </Link>
      </StepLayout>
    )
  }

  const { payer, rows, total, payerReceives } = outcome
  const friends = rows.filter((row) => row.friend.id !== payer.id)
  const payerRow = rows.find((row) => row.friend.id === payer.id)

  return (
    <StepLayout
      step="split"
      title="Here's the split"
      actions={
        payerReceives > 0 && (
          <ActionBar>
            <Button
              onClick={() => {
                void navigate(PATHS.settle)
              }}
            >
              Settle up with UPI
            </Button>
          </ActionBar>
        )
      }
    >
      <section className={styles.hero} aria-labelledby="hero-title">
        <h2 id="hero-title" className={styles.heroLabel}>
          {payer.name} gets back
        </h2>
        <p className={styles.heroAmount}>{formatRupees(payerReceives)}</p>
        <p className={styles.heroCheck}>
          ✓ Shares add up to the bill total of {formatRupees(total)}
        </p>
      </section>

      <ul className={styles.list} aria-label="Shares">
        {friends.map((row) => (
          <PersonCard
            key={row.friend.id}
            row={row}
            caption={caption(row, state.mode, rows.length)}
          />
        ))}
        {payerRow && (
          <PersonCard
            row={payerRow}
            caption={`Paid the bill · own share ${formatRupees(payerRow.share)}`}
            isPayer
          />
        )}
      </ul>
    </StepLayout>
  )
}

function caption(row: SummaryRow, mode: string, people: number): string {
  if (row.lines.length > 0) {
    return row.lines.map((line) => `${line.label} ${formatRupees(line.amount)}`).join(' · ')
  }
  return mode === 'equal' ? `Equal share, 1 of ${String(people)}` : 'Custom amount'
}

function PersonCard({
  row,
  caption: text,
  isPayer = false,
}: {
  row: SummaryRow
  caption: string
  isPayer?: boolean
}) {
  return (
    <Card as="li" tone={isPayer ? 'neutral' : 'default'} className={styles.personCard}>
      <Avatar person={row.friend} />
      <div className={styles.personBody}>
        <span className={styles.personName}>{row.friend.name}</span>
        <span className={styles.caption}>{text}</span>
      </div>
      <span className={styles.personAmount}>
        {isPayer ? formatRupees(row.share) : formatRupees(row.owes)}
        <span className="visually-hidden">{isPayer ? ' share' : ' owes'}</span>
      </span>
    </Card>
  )
}
