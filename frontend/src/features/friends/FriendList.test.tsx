import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FriendList } from './FriendList'
import type { Friend } from '@/features/bill/billTypes'

const friends: Friend[] = [
  { id: 'f1', name: 'Alice' },
  { id: 'f2', name: 'Bob' },
  { id: 'f3', name: 'Carol' },
]

describe('FriendList', () => {
  it('renders a list of friends', () => {
    render(<FriendList friends={friends} onRemove={vi.fn()} />)
    for (const friend of friends) {
      expect(screen.getByText(friend.name)).toBeInTheDocument()
    }
  })
  it('renders the heading', () => {
    render(<FriendList friends={[]} onRemove={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Friends' })).toBeInTheDocument()
  })
  it('renders the correct number of list items', () => {
    render(<FriendList friends={friends} onRemove={vi.fn()} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(friends.length)
  })
})
