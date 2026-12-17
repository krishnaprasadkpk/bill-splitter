import { vi } from 'vitest'

export interface FakeUser {
  id: string
  name: string
  email: string
  upi_id: string | null
}

export const FAKE_PASSWORD = 'correct horse'

export interface FakeSplit {
  id: string
  bill: Record<string, unknown>
}

/**
 * Replaces fetch with an in-memory version of the accounts API: sign up, log in, log out,
 * read and update the profile, and the signed-in user's saved splits.
 * Pass a user to start signed in, and splits (newest first) to start with saved splits.
 */
export function stubAuthApi(signedIn: FakeUser | null = null, savedSplits: FakeSplit[] = []) {
  let user = signedIn
  const accounts = new Map<string, FakeUser>(signedIn ? [[signedIn.email, signedIn]] : [])
  // Newest first, like the real API.
  let splits = [...savedSplits]

  function respond(status: number, body?: unknown): Response {
    return body === undefined ? new Response(null, { status }) : Response.json(body, { status })
  }

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(input instanceof Request ? input.url : String(input), 'http://app')
      .pathname
    const method = init?.method ?? 'GET'
    const body = (typeof init?.body === 'string' ? JSON.parse(init.body) : {}) as Record<
      string,
      string
    >

    const route = `${method} ${path}`
    if (route === 'GET /api/me') return Promise.resolve(user ? respond(200, user) : respond(401))
    if (route === 'POST /api/auth/refresh') return Promise.resolve(respond(401))
    if (route === 'POST /api/auth/signup') {
      const email = (body.email ?? '').toLowerCase()
      if (accounts.has(email)) return Promise.resolve(respond(409))
      user = { id: `u-${email}`, name: body.name ?? '', email, upi_id: null }
      accounts.set(email, user)
      return Promise.resolve(respond(201, user))
    }
    if (route === 'POST /api/auth/login') {
      const account = accounts.get((body.email ?? '').toLowerCase())
      if (!account || body.password !== FAKE_PASSWORD) return Promise.resolve(respond(401))
      user = account
      return Promise.resolve(respond(200, user))
    }
    if (route === 'POST /api/auth/logout') {
      user = null
      return Promise.resolve(respond(204))
    }
    if (route === 'PATCH /api/me' && user) {
      user = { ...user, ...body }
      accounts.set(user.email, user)
      return Promise.resolve(respond(200, user))
    }
    if (path.startsWith('/api/splits')) {
      if (!user) return Promise.resolve(respond(401))
      const id = decodeURIComponent(path.slice('/api/splits/'.length))
      if (method === 'GET') return Promise.resolve(respond(200, splits))
      splits = splits.filter((split) => split.id !== id)
      if (method === 'DELETE') return Promise.resolve(respond(204))
      const saved = { id, bill: body.bill as unknown as Record<string, unknown> }
      splits = [saved, ...splits]
      return Promise.resolve(respond(200, saved))
    }
    return Promise.resolve(respond(404))
  })

  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
