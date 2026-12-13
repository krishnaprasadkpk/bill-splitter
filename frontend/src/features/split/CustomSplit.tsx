import { useBill } from '@/features/bill/useBill'
import { Hint } from '@/shared/ui/Hint'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import styles from './CustomSplit.module.css'

export function CustomSplit() {
  const { state, dispatch } = useBill()

  if (state.friends.length === 0) {
    return <Hint>Add friends to enter their amounts.</Hint>
  }

  return (
    <fieldset className={styles.amounts}>
      <legend>Amount per person</legend>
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
    </fieldset>
  )
}
