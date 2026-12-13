import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import styles from './AddFriendForm.module.css'

interface AddFriendFormProps {
  onAdd: (name: string) => void
}

export function AddFriendForm({ onAdd }: AddFriendFormProps) {
  const [name, setName] = useState('')

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setName('')
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Friend's name" htmlFor="friend-name">
        <div className={styles.row}>
          <input
            type="text"
            id="friend-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
          />
          <Button type="submit">Add friend</Button>
        </div>
      </Field>
    </form>
  )
}
