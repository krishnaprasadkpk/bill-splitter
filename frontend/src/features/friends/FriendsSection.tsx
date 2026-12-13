import { useBill } from '@/features/bill/useBill'
import { Card } from '@/shared/ui/Card'
import { AddFriendForm } from './AddFriendForm'
import { FriendList } from './FriendList'
import { PayerSelect } from './PayerSelect'

/** Connects the presentational friend components to the shared bill state. */
export function FriendsSection() {
  const { state, dispatch } = useBill()

  return (
    <Card>
      <FriendList
        friends={state.friends}
        onRemove={(id) => {
          dispatch({ type: 'friendRemoved', id })
        }}
      />
      <AddFriendForm
        onAdd={(name) => {
          dispatch({ type: 'friendAdded', id: crypto.randomUUID(), name })
        }}
      />
      <PayerSelect
        friends={state.friends}
        payerId={state.payerId}
        onChange={(id) => {
          dispatch({ type: 'payerSelected', id })
        }}
      />
    </Card>
  )
}
