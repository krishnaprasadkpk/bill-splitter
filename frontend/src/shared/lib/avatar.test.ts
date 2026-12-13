import { describe, expect, it } from 'vitest'
import { avatarColour, initials } from './avatar'

describe('avatar', () => {
  it('uses up to two initials, from the first and last word', () => {
    expect(initials('alice')).toBe('A')
    expect(initials('  Krishna Prasad K ')).toBe('KK')
    expect(initials('')).toBe('')
  })

  it('keeps the same colour for the same person', () => {
    expect(avatarColour('friend-1')).toBe(avatarColour('friend-1'))
    expect(avatarColour('friend-1')).toMatch(/^var\(--avatar-([1-9]|10)\)$/)
  })
})
