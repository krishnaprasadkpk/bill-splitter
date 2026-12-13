import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddFriendForm } from './AddFriendForm'

describe('AddFriendForm', () => {
  it('submits the trimmed name and clears the input', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<AddFriendForm onAdd={onAdd} />)

    const input = screen.getByLabelText("Friend's name")
    await user.type(input, '  Alice  {Enter}')

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Alice')
    expect(input).toHaveValue('')
  })

  it('ignores an empty name', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<AddFriendForm onAdd={onAdd} />)

    await user.type(screen.getByLabelText("Friend's name"), '   ')
    await user.click(screen.getByRole('button', { name: 'Add friend' }))

    expect(onAdd).not.toHaveBeenCalled()
  })
})
