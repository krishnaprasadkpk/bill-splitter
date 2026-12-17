import { useId, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { computeSplit, type SummaryRow } from '@/features/bill/computeSplit'
import type { Friend } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { addPaise, formatRupees, ZERO_PAISE, type Paise } from '@/domain/money'
import { buildUpiLink, isValidUpiId, normalizeUpiId } from '@/domain/upi'
import { cx } from '@/shared/lib/cx'
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Avatar } from '@/shared/ui/Avatar'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Field } from '@/shared/ui/Field'
import { Hint } from '@/shared/ui/Hint'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { StatusChip } from '@/shared/ui/StatusChip'
import { QrCard } from './QrCard'
import { PATHS } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'

type Status = 'pending' | 'received' | 'changed'

function statusOf(row: SummaryRow, received: Paise | undefined): Status {
  if (received === undefined) return 'pending'
  return received === row.owes ? 'received' : 'changed'
}

/** The payer ticks off each friend once the money shows up in their bank or UPI app. */
export function SettleStep() {
  const { state, dispatch } = useBill()
  const { user } = useAuth()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const upiInputId = useId()
  const upiErrorId = useId()
  // undefined = follow the next friend still to pay; '' = the payer collapsed every row.
  const [chosenId, setChosenId] = useState<string | undefined>()
  const outcome = computeSplit(state)

  if (!outcome.ok) return <Navigate to={PATHS.summary} replace />

  const { payer } = outcome
  const debtors = outcome.rows.filter((row) => row.owes > 0)
  const statusById = new Map(
    debtors.map((row) => [row.friend.id, statusOf(row, state.receivedPayments[row.friend.id])]),
  )
  const pending = debtors.filter((row) => statusById.get(row.friend.id) !== 'received')
  const selected =
    chosenId === undefined
      ? (pending[0] ?? null)
      : (debtors.find((row) => row.friend.id === chosenId) ?? null)
  const allPaid = debtors.length > 0 && pending.length === 0

  const upiInput = payer.upiId ?? ''
  const upiId = isValidUpiId(upiInput) ? normalizeUpiId(upiInput) : null
  const showUpiError = upiInput.trim() !== '' && upiId === null
  const note = state.title.trim() || 'Bill split'
  const received = addPaise(
    ZERO_PAISE,
    ...debtors.flatMap((row) => (statusById.get(row.friend.id) === 'received' ? [row.owes] : [])),
  )

  function markReceived(row: SummaryRow) {
    dispatch({ type: 'paymentReceived', friendId: row.friend.id, amount: row.owes })
    // Move on to the next friend who still has to pay.
    const next = pending.find((entry) => entry.friend.id !== row.friend.id)
    setChosenId(next?.friend.id ?? '')
  }

  function panel(row: SummaryRow) {
    const status = statusById.get(row.friend.id) ?? 'pending'
    const amount = formatRupees(row.owes)
    const undo = (
      <Button
        variant="text"
        onClick={() => {
          dispatch({ type: 'paymentUndone', friendId: row.friend.id })
        }}
      >
        Undo
      </Button>
    )

    if (status === 'received') {
      return (
        <div className={styles.panelRow}>
          <span className={styles.caption}>You marked {amount} as received.</span>
          {undo}
        </div>
      )
    }

    return (
      <div className={styles.panel}>
        {status === 'changed' && (
          <Banner tone="warning">
            ⚠ You marked {formatRupees(state.receivedPayments[row.friend.id] ?? ZERO_PAISE)} as
            received, but the bill changed and {row.friend.name} now owes {amount}.
          </Banner>
        )}
        {upiId ? (
          <QrCard
            friendName={row.friend.name}
            payerName={payer.name}
            payerUpiId={upiId}
            upiLink={buildUpiLink({
              payeeUpiId: upiId,
              payeeName: payer.name,
              amount: row.owes,
              note,
            })}
            owes={row.owes}
            onReceived={() => {
              markReceived(row)
            }}
          />
        ) : (
          <>
            <Hint>Add your UPI ID above to show a QR code {row.friend.name} can scan.</Hint>
            <Button
              onClick={() => {
                markReceived(row)
              }}
            >
              Mark {amount} received
            </Button>
          </>
        )}
        {status === 'changed' && undo}
      </div>
    )
  }

  return (
    <StepLayout
      step="split"
      title="Settle up"
      subtitle="Friends pay with any UPI app. Check your bank, then mark each payment received."
      backTo={PATHS.summary}
      aside={
        selected && !allPaid ? (
          <Card as="section" aria-label={`Pay ${payer.name}: ${selected.friend.name}`}>
            <PersonLine friend={selected.friend} amount={selected.owes} />
            {panel(selected)}
          </Card>
        ) : undefined
      }
    >
      <Field label={`${payer.name}'s UPI ID`} htmlFor={upiInputId}>
        <input
          id={upiInputId}
          type="text"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="name@bank"
          value={upiInput}
          aria-invalid={showUpiError}
          aria-describedby={showUpiError ? upiErrorId : undefined}
          onChange={(event) => {
            dispatch({ type: 'friendUpiIdChanged', id: payer.id, upiId: event.target.value })
          }}
        />
      </Field>
      {showUpiError && (
        <p id={upiErrorId} className={styles.error}>
          Enter a UPI ID like name@okaxis or 9876543210@ybl.
        </p>
      )}
      {upiInput.trim() === '' && user?.upiId && (
        <Button
          variant="secondary"
          onClick={() => {
            dispatch({ type: 'friendUpiIdChanged', id: payer.id, upiId: user.upiId ?? '' })
          }}
        >
          Use my UPI ID ({user.upiId})
        </Button>
      )}

      <div className={styles.progress}>
        <p className={styles.progressLabel} role="status">
          <span>
            Received {formatRupees(received)} of {formatRupees(outcome.payerReceives)}
          </span>
          <span>
            {debtors.length - pending.length} of {debtors.length} paid
          </span>
        </p>
        <ProgressBar value={received} max={outcome.payerReceives} label="Money received" />
      </div>

      {allPaid && (
        <section className={styles.hero} aria-labelledby="all-paid">
          <h2 id="all-paid" className={styles.heroLabel}>
            🎉 Everyone has paid {payer.name} back
          </h2>
          <Link to={PATHS.home} className={styles.heroLink}>
            Start a new split
          </Link>
        </section>
      )}

      {debtors.length === 0 && <Hint>Nobody owes {payer.name} anything for this bill.</Hint>}

      <ul className={styles.list} aria-label="Friends to settle with">
        {debtors.map((row) => {
          const status = statusById.get(row.friend.id) ?? 'pending'
          const isSelected = selected?.friend.id === row.friend.id
          const panelId = `settle-${row.friend.id}`
          return (
            <Card
              as="li"
              key={row.friend.id}
              aria-label={row.friend.name}
              className={cx(isSelected && isDesktop && styles.selected)}
            >
              <button
                type="button"
                className={styles.rowButton}
                aria-expanded={isDesktop ? undefined : isSelected}
                aria-controls={isDesktop ? undefined : panelId}
                aria-pressed={isDesktop ? isSelected : undefined}
                onClick={() => {
                  setChosenId(isSelected && !isDesktop ? '' : row.friend.id)
                }}
              >
                <PersonLine friend={row.friend} amount={row.owes} />
                <StatusBadge status={status} />
              </button>
              {!isDesktop && isSelected && <div id={panelId}>{panel(row)}</div>}
            </Card>
          )
        })}
      </ul>
    </StepLayout>
  )
}

function PersonLine({ friend, amount }: { friend: Friend; amount: Paise }) {
  return (
    <span className={styles.personLine}>
      <Avatar person={friend} />
      <span className={styles.personName}>{friend.name}</span>
      <span className={styles.amount}>{formatRupees(amount)}</span>
    </span>
  )
}

function StatusBadge({ status }: { status: Status }) {
  switch (status) {
    case 'received':
      return (
        <StatusChip tone="success" icon="✓">
          Received
        </StatusChip>
      )
    case 'changed':
      return (
        <StatusChip tone="warning" icon="⚠">
          Bill changed
        </StatusChip>
      )
    case 'pending':
      return (
        <StatusChip tone="warning" icon="◔">
          Pending
        </StatusChip>
      )
  }
}
