import { useId } from 'react'
import { computeSplit } from '@/features/bill/computeSplit'
import { useBill } from '@/features/bill/useBill'
import { addPaise, formatRupees, ZERO_PAISE } from '@/domain/money'
import { buildUpiLink, isValidUpiId, normalizeUpiId } from '@/domain/upi'
import { Card } from '@/shared/ui/Card'
import { Field } from '@/shared/ui/Field'
import { Hint } from '@/shared/ui/Hint'
import { SettleRow } from './SettleRow'
import styles from './SettleUp.module.css'

/** Helps friends pay the payer back through UPI and lets the payer tick off who has paid. */
export function SettleUp() {
  const { state, dispatch } = useBill()
  const upiInputId = useId()
  const upiErrorId = useId()
  const outcome = computeSplit(state)

  if (!outcome.ok || outcome.payerReceives <= 0) return null

  const { payer } = outcome
  const upiInput = payer.upiId ?? ''
  const upiId = isValidUpiId(upiInput) ? normalizeUpiId(upiInput) : null
  const showUpiError = upiInput.trim() !== '' && upiId === null
  const note = state.title.trim() || 'Bill split'
  const debtors = outcome.rows.filter((row) => row.owes > 0)
  const received = addPaise(
    ZERO_PAISE,
    ...debtors.flatMap((row) => {
      const amount = state.receivedPayments[row.friend.id]
      return amount === undefined ? [] : [amount]
    }),
  )

  return (
    <Card title="Settle up">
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
      {showUpiError ? (
        <p id={upiErrorId} className={styles.error}>
          Enter a UPI ID like name@okaxis or 9876543210@ybl.
        </p>
      ) : upiId === null ? (
        <Hint>Add it to get a UPI QR code for each friend.</Hint>
      ) : (
        <Hint>
          Friends scan their QR with any UPI app. Check your bank or UPI app, then mark each payment
          as received. This app cannot see payments.
        </Hint>
      )}

      <p role="status" className={styles.progress}>
        Received {formatRupees(received)} of {formatRupees(outcome.payerReceives)}
      </p>

      <ul className={styles.rows}>
        {debtors.map((row) => (
          <SettleRow
            key={row.friend.id}
            friendName={row.friend.name}
            payerName={payer.name}
            payerUpiId={upiId}
            owes={row.owes}
            received={state.receivedPayments[row.friend.id]}
            upiLink={
              upiId &&
              buildUpiLink({ payeeUpiId: upiId, payeeName: payer.name, amount: row.owes, note })
            }
            onReceived={() => {
              dispatch({ type: 'paymentReceived', friendId: row.friend.id, amount: row.owes })
            }}
            onUndo={() => {
              dispatch({ type: 'paymentUndone', friendId: row.friend.id })
            }}
          />
        ))}
      </ul>
    </Card>
  )
}
