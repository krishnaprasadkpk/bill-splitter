import { X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useBill } from '@/features/bill/useBill'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { ChoiceChip } from '@/shared/ui/ChoiceChip'
import { Field } from '@/shared/ui/Field'
import { Hint } from '@/shared/ui/Hint'
import { StatusChip } from '@/shared/ui/StatusChip'
import { nextPath } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'
import { createId } from '@/shared/lib/createId'

export function PeopleStep() {
  const { state, dispatch } = useBill()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const { friends, payerId } = state
  const count = friends.length

  function addPerson(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    if (friends.some((friend) => friend.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`${trimmed} is already added. Add a surname or initial to tell them apart.`)
      return
    }
    dispatch({ type: 'friendAdded', id: createId(), name: trimmed })
    setName('')
    setError('')
  }

  const blocker =
    count < 2
      ? 'Add at least 2 people to continue'
      : payerId === null
        ? 'Choose who paid to continue'
        : null

  return (
    <StepLayout
      step="people"
      title="Who's splitting?"
      subtitle="Add everyone who shared the bill, including you."
      actions={
        <ActionBar>
          <Button
            disabled={blocker !== null}
            onClick={() => {
              void navigate(nextPath(state.mode, 'people'))
            }}
          >
            {blocker ?? `Continue with ${String(count)} people`}
          </Button>
        </ActionBar>
      }
    >
      <form onSubmit={addPerson} className={styles.addRow}>
        <Field label="Add a person" htmlFor="person-name" className={styles.grow}>
          <input
            id="person-name"
            autoComplete="off"
            placeholder="Name"
            maxLength={40}
            value={name}
            aria-invalid={error !== ''}
            aria-describedby={error ? 'person-error' : undefined}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
          />
        </Field>
        <Button type="submit" variant="secondary" className={styles.addButton}>
          Add
        </Button>
      </form>
      {error && (
        <p id="person-error" role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {count === 0 ? (
        <Hint>Start with yourself, then add your friends.</Hint>
      ) : (
        <ul className={styles.list} aria-label="People">
          {friends.map((friend) => (
            <Card as="li" key={friend.id} className={styles.personRow}>
              <Avatar person={friend} />
              <span className={styles.personName}>{friend.name}</span>
              {friend.id === payerId && (
                <StatusChip tone="neutral" icon="₹">
                  Paid
                </StatusChip>
              )}
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Remove ${friend.name}`}
                onClick={() => {
                  dispatch({ type: 'friendRemoved', id: friend.id })
                }}
              >
                <X aria-hidden="true" size={20} />
              </button>
            </Card>
          ))}
        </ul>
      )}

      {count > 0 && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Who paid the bill?</legend>
          <div className={styles.chips}>
            {friends.map((friend) => (
              <ChoiceChip
                key={friend.id}
                type="radio"
                name="payer"
                personId={friend.id}
                checked={friend.id === payerId}
                onChange={() => {
                  dispatch({ type: 'payerSelected', id: friend.id })
                }}
              >
                {friend.name}
              </ChoiceChip>
            ))}
          </div>
        </fieldset>
      )}
    </StepLayout>
  )
}
