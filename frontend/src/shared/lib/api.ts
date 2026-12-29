const API_URL: string = import.meta.env.VITE_API_URL ?? ''

/** The API answered with an error status (as opposed to the network failing). */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`API request failed with status ${String(status)}`)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
}

let refreshing: Promise<boolean> | null = null

/** Gets new login cookies. Calls made at the same moment share one refresh request. */
function refreshSession(): Promise<boolean> {
  refreshing ??= send('/api/auth/refresh', { method: 'POST' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

function send(path: string, { method = 'GET', body }: RequestOptions): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method,
    // Login lives in httpOnly cookies, which page scripts can't read; the browser attaches them.
    credentials: 'include',
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
}

/**
 * Calls the API and returns the parsed JSON (undefined for 204). When the short-lived access
 * cookie has expired (401), refreshes the session once and retries.
 */
export async function apiRequest(path: string, options: RequestOptions = {}): Promise<unknown> {
  let response = await send(path, options)
  if (response.status === 401 && !path.startsWith('/api/auth/') && (await refreshSession())) {
    response = await send(path, options)
  }
  if (!response.ok) throw new ApiError(response.status)
  return response.status === 204 ? undefined : response.json()
}
