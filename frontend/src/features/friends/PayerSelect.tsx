import type { Friend } from '@/features/bill/billTypes'
import { Field } from '@/shared/ui/Field'

interface PayerSelectProps {
  friends: Friend[]
  payerId: string | null
  onChange: (payerId: string | null) => void
}

export function PayerSelect({ friends, payerId, onChange }: PayerSelectProps) {
  return (
    <Field label="Who paid the bill?" htmlFor="payer">
      <select
        id="payer"
        value={payerId ?? ''}
        disabled={friends.length === 0}
        onChange={(event) => {
          onChange(event.target.value || null)
        }}
      >
        <option value="">Select a friend</option>
        {friends.map((friend) => (
          <option key={friend.id} value={friend.id}>
            {friend.name}
          </option>
        ))}
      </select>
    </Field>
  )
}
