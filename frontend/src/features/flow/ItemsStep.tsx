import { useNavigate } from 'react-router'
import { computeSplit, type SplitOutcome } from '@/features/bill/computeSplit'
import type { BillState } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { formatRupees } from '@/domain/money'
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Avatar, AvatarStack } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Hint } from '@/shared/ui/Hint'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { ChargesCard } from './ChargesCard'
import { ItemCard } from './ItemCard'
import { isAssigned, itemLabel, itemTotals } from './itemTotals'
import { PATHS } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'
import { createId } from '@/shared/lib/createId'

export function ItemsStep() {
  const { state, dispatch } = useBill()
  const navigate = useNavigate()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const outcome = computeSplit(state)
  const { items, friends } = state
  const assignedCount = items.filter(isAssigned).length
  const totals = itemTotals(state)
  const payer = friends.find((friend) => friend.id === state.payerId)

  const firstUnassigned = items.findIndex((item) => !isAssigned(item))
  const firstItem = items[firstUnassigned]
  const blocker = outcome.ok
    ? null
    : items.length === 0
      ? 'Add an item to continue'
      : firstItem
        ? `Assign ${itemLabel(firstItem, firstUnassigned)} to continue`
        : (outcome.problems[0]?.replace(/\.$/, '') ?? 'Check the items')

  const continueButton = (
    <Button
      disabled={blocker !== null}
      onClick={() => {
        void navigate(PATHS.summary)
      }}
    >
      {blocker ?? 'See the split'}
    </Button>
  )

  return (
    <StepLayout
      step="items"
      title="Who had what?"
      subtitle="Tap everyone who shared each item."
      context={payer && `Paid by ${payer.name}`}
      aside={
        <LiveSplit outcome={computeSplit(assignedOnly(state))} total={totals.bill}>
          {continueButton}
        </LiveSplit>
      }
      actions={
        !isDesktop && (
          <ActionBar>
            <div className={styles.barSummary}>
              <AvatarStack people={friends} />
              <span>
                Bill {formatRupees(totals.bill)}
                {totals.left > 0 && ` · ${formatRupees(totals.left)} left`}
              </span>
            </div>
            {continueButton}
          </ActionBar>
        )
      }
    >
      {items.length > 0 && (
        <div className={styles.progress}>
          <p className={styles.progressLabel}>
            <span>
              {assignedCount} of {items.length} items assigned
            </span>
            <span>{Math.round((assignedCount / items.length) * 100)}%</span>
          </p>
          <ProgressBar value={assignedCount} max={items.length} label="Items assigned" />
        </div>
      )}

      {items.length === 0 ? (
        <Hint>No items yet. Add each dish and its price, or go back and scan the bill.</Hint>
      ) : (
        <ul className={styles.list} aria-label="Items">
          {items.map((item, index) => (
            <ItemCard key={item.id} item={item} index={index} friends={friends} />
          ))}
        </ul>
      )}

      <Button
        variant="dashed"
        onClick={() => {
          dispatch({ type: 'itemAdded', id: createId() })
        }}
      >
        + Add item
      </Button>

      <ChargesCard />
    </StepLayout>
  )
}

function assignedOnly(state: BillState): BillState {
  return { ...state, items: state.items.filter(isAssigned) }
}

interface LiveSplitProps {
  outcome: SplitOutcome
  total: ReturnType<typeof itemTotals>['bill']
  children: React.ReactNode
}

/** Desktop side panel: each person's share so far, updated as items are ticked. */
function LiveSplit({ outcome, total, children }: LiveSplitProps) {
  return (
    <Card as="section" aria-labelledby="live-split-title" className={styles.liveSplit}>
      <h2 id="live-split-title" className={styles.cardTitle}>
        Live split
      </h2>
      <p className={styles.liveTotal}>{formatRupees(total)}</p>
      {outcome.ok ? (
        <ul className={styles.list}>
          {outcome.rows.map((row) => (
            <li key={row.friend.id} className={styles.shareRow}>
              <Avatar person={row.friend} />
              <span className={styles.personName}>{row.friend.name}</span>
              <span className={styles.amount}>{formatRupees(row.share)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Hint>Shares appear here as you assign items.</Hint>
      )}
      {children}
    </Card>
  )
}
