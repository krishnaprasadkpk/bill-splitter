import { Link, useNavigate } from 'react-router'
import { computeSplit } from '@/features/bill/computeSplit'
import { useBill } from '@/features/bill/useBill'
import { addPaise, formatRupees, parseRupees, subtractPaise, ZERO_PAISE } from '@/domain/money'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { PATHS } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'

/** Custom split: type what each person pays until it adds up to the bill. */
export function AmountsStep() {
  const { state, dispatch } = useBill()
  const navigate = useNavigate()
  const outcome = computeSplit(state)
  const total = parseRupees(state.total) ?? ZERO_PAISE
  const entered = addPaise(
    ZERO_PAISE,
    ...state.friends.map(
      (friend) => parseRupees(state.customAmounts[friend.id] ?? '') ?? ZERO_PAISE,
    ),
  )
  const left = subtractPaise(total, entered)

  return (
    <StepLayout
      step="items"
      title="Who pays how much?"
      subtitle="Type each person's share. They must add up to the bill."
      actions={
        <ActionBar>
          <Button
            disabled={!outcome.ok}
            onClick={() => {
              void navigate(PATHS.summary)
            }}
          >
            {outcome.ok
              ? 'See the split'
              : (outcome.problems[0]?.replace(/\.$/, '') ?? 'Check the amounts')}
          </Button>
        </ActionBar>
      }
    >
      <div className={styles.progress}>
        <p className={styles.progressLabel}>
          <span>
            {formatRupees(entered)} of {formatRupees(total)}
          </span>
          <span>
            {left >= 0
              ? `${formatRupees(left)} left`
              : `${formatRupees(subtractPaise(entered, total))} over`}
          </span>
        </p>
        <ProgressBar value={entered} max={total} label="Amount assigned" />
        <Link to={PATHS.bill} className={styles.inlineLink}>
          Change bill total
        </Link>
      </div>

      <Card as="section" aria-label="Amounts">
        {state.friends.map((friend) => (
          <MoneyInput
            key={friend.id}
            id={`custom-${friend.id}`}
            label={friend.name}
            value={state.customAmounts[friend.id] ?? ''}
            onChange={(amount) => {
              dispatch({ type: 'customAmountChanged', friendId: friend.id, amount })
            }}
          />
        ))}
      </Card>
    </StepLayout>
  )
}
