import type { Friend, ItemDraft } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { Hint } from '@/shared/ui/Hint'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import styles from './ItemEditor.module.css'

const PORTION_OPTIONS = [1, 2, 3, 4, 5]

interface ItemEditorProps {
  item: ItemDraft
  index: number
  friends: Friend[]
}

export function ItemEditor({ item, index, friends }: ItemEditorProps) {
  const { dispatch } = useBill()
  const label = item.name.trim() || `Item ${index + 1}`

  function setPortions(friendId: string, portions: number) {
    dispatch({ type: 'itemPortionsChanged', itemId: item.id, friendId, portions })
  }

  return (
    <fieldset className={styles.editor}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.row}>
        <Field label="Item name" htmlFor={`item-name-${item.id}`} className={styles.grow}>
          <input
            id={`item-name-${item.id}`}
            value={item.name}
            placeholder="e.g. Paneer tikka"
            onChange={(event) => {
              dispatch({ type: 'itemChanged', id: item.id, changes: { name: event.target.value } })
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
      </div>

      <Hint>Who had it?</Hint>
      <div className={styles.chips}>
        {friends.map((friend) => {
          const portions = item.portions[friend.id] ?? 0
          return (
            <div key={friend.id} className={styles.chipGroup}>
              <label className={styles.chip}>
                <input
                  type="checkbox"
                  checked={portions > 0}
                  onChange={(event) => {
                    setPortions(friend.id, event.target.checked ? 1 : 0)
                  }}
                />
                {friend.name}
              </label>
              {portions > 0 && (
                <select
                  className={styles.portions}
                  aria-label={`${friend.name}'s portions of ${label}`}
                  value={portions}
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
              )}
            </div>
          )
        })}
      </div>

      <Button
        variant="link"
        danger
        aria-label={`Remove ${label}`}
        onClick={() => {
          dispatch({ type: 'itemRemoved', id: item.id })
        }}
      >
        Remove item
      </Button>
    </fieldset>
  )
}
