import type { Friend } from '@/features/bill/billTypes'
import { Button } from '@/shared/ui/Button'
import styles from './FriendList.module.css'

interface FriendListProps {
  friends: Friend[]
  onRemove: (id: string) => void
}

export function FriendList({ friends, onRemove }: FriendListProps) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Friends</h2>
      {friends.length === 0 ? (
        <p>No friends added yet.</p>
      ) : (
        <ul className={styles.list}>
          {friends.map((friend) => (
            <li key={friend.id} className={styles.item}>
              {friend.name}
              <Button
                variant="link"
                danger
                aria-label={`Remove ${friend.name}`}
                onClick={() => {
                  onRemove(friend.id)
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
