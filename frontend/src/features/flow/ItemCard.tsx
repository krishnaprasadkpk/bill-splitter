import { useState } from 'react'
import type { Friend, ItemDraft } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { formatRupees, parseRupees } from '@/domain/money'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { ChoiceChip } from '@/shared/ui/ChoiceChip'
import { Field } from '@/shared/ui/Field'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import { itemLabel } from './itemTotals'
import styles from './flow.module.css'

const PORTION_OPTIONS = [1, 2, 3, 4, 5]

interface ItemCardProps {
  item: ItemDraft
  index: number
  friends: Friend[]
}

export function ItemCard({ item, index, friends }: ItemCardProps) {
  const { dispatch } = useBill()
  // New, empty items open straight into the editor.
  const [editing, setEditing] = useState(() => item.name === '' && item.amount === '')
  const label = itemLabel(item, index)
  const price = parseRupees(item.amount)
  const assigned = friends.some((friend) => (item.portions[friend.id] ?? 0) > 0)
  const sharers = friends.filter((friend) => (item.portions[friend.id] ?? 0) > 0)

  function setPortions(friendId: string, portions: number) {
    dispatch({ type: 'itemPortionsChanged', itemId: item.id, friendId, portions })
  }

  return (
    <Card as="li" tone={assigned ? 'default' : 'warning'} aria-label={label}>
      <div className={styles.itemHeader}>
        <span className={styles.itemName}>{label}</span>
        <span className={styles.itemPrice}>{price === null ? '₹ –' : formatRupees(price)}</span>
      </div>

      {editing ? (
        <div className={styles.editor}>
          <Field label="Item name" htmlFor={`item-name-${item.id}`}>
            <input
              id={`item-name-${item.id}`}
              placeholder="e.g. Paneer tikka"
              maxLength={80}
              value={item.name}
              onChange={(event) => {
                dispatch({
                  type: 'itemChanged',
                  id: item.id,
                  changes: { name: event.target.value },
                })
              }}
            />
          </Field>
          <MoneyInput
            id={`item-amount-${item.id}`}
            label="Price"
            value={item.amount}
            onChange={(amount) => {
              dispatch({ type: 'itemChanged', id: item.id, changes: { amount } })
            }}
          />
          {sharers.map((friend) => (
            <Field
              key={friend.id}
              label={`${friend.name}'s portions`}
              htmlFor={`portions-${item.id}-${friend.id}`}
            >
              <select
                id={`portions-${item.id}-${friend.id}`}
                value={item.portions[friend.id] ?? 1}
                onChange={(event) => {
                  setPortions(friend.id, Number(event.target.value))
                }}
              >
                {PORTION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    ×{option}
                  </option>
                ))}
              </select>
            </Field>
          ))}
          <div className={styles.editorActions}>
            <Button
              variant="text"
              danger
              aria-label={`Remove ${label}`}
              onClick={() => {
                dispatch({ type: 'itemRemoved', id: item.id })
              }}
            >
              Remove item
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(false)
              }}
            >
              Done
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="text"
          className={styles.editButton}
          aria-label={`Edit ${label}`}
          onClick={() => {
            setEditing(true)
          }}
        >
          Edit
        </Button>
      )}

      <fieldset className={styles.fieldset}>
        <legend className={assigned ? 'visually-hidden' : styles.warningHint}>
          {assigned ? `Who had ${label}?` : '⚠ Tap who had this'}
        </legend>
        <div className={styles.chips}>
          {friends.map((friend) => {
            const portions = item.portions[friend.id] ?? 0
            return (
              <ChoiceChip
                key={friend.id}
                type="checkbox"
                personId={friend.id}
                checked={portions > 0}
                onChange={(event) => {
                  setPortions(friend.id, event.target.checked ? 1 : 0)
                }}
              >
                {friend.name}
                {portions > 1 && (
                  <span aria-label={`, ${String(portions)} portions`}> ×{portions}</span>
                )}
              </ChoiceChip>
            )
          })}
        </div>
      </fieldset>
    </Card>
  )
}
