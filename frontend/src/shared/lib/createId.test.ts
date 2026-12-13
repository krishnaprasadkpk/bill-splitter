import { afterEach, describe, expect, it, vi } from 'vitest'
import { createId } from './createId'

describe('createId', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('still creates unique IDs on insecure pages without crypto.randomUUID', () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })

    const first = createId()
    expect(first).toMatch(/^[0-9a-f]{32}$/)
    expect(createId()).not.toBe(first)
  })
})
