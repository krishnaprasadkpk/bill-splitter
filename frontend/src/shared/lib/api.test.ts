import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './api'

function stubResponses(...responses: Response[]) {
  const fetchMock = vi.fn(() => Promise.resolve(responses.shift() ?? new Response(null)))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const paths = (fetchMock: ReturnType<typeof stubResponses>) =>
  fetchMock.mock.calls.map((call: unknown[]) => call[0])

describe('apiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('refreshes an expired session once and retries', async () => {
    const fetchMock = stubResponses(
      new Response(null, { status: 401 }),
      new Response(null, { status: 200 }),
      Response.json({ name: 'Krish' }),
    )

    await expect(apiRequest('/api/me')).resolves.toEqual({ name: 'Krish' })
    expect(paths(fetchMock)).toEqual(['/api/me', '/api/auth/refresh', '/api/me'])
  })

  it('gives up when the refresh fails too', async () => {
    const fetchMock = stubResponses(
      new Response(null, { status: 401 }),
      new Response(null, { status: 401 }),
    )

    await expect(apiRequest('/api/me')).rejects.toEqual(new ApiError(401))
    expect(paths(fetchMock)).toEqual(['/api/me', '/api/auth/refresh'])
  })

  it('does not refresh when signing in fails', async () => {
    const fetchMock = stubResponses(new Response(null, { status: 401 }))

    await expect(apiRequest('/api/auth/login', { method: 'POST', body: {} })).rejects.toThrow()
    expect(paths(fetchMock)).toEqual(['/api/auth/login'])
  })
})
