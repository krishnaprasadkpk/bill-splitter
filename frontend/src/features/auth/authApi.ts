import { ApiError, apiRequest } from '@/shared/lib/api'

export interface User {
  id: string
  name: string
  email: string
  upiId: string | null
}

export interface SignUpInput {
  name: string
  email: string
  password: string
}

export interface LogInInput {
  email: string
  password: string
}

export interface ProfileChanges {
  name?: string
  upiId?: string | null
}

export async function fetchCurrentUser(): Promise<User | null> {
  try {
    return toUser(await apiRequest('/api/me'))
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function signUp(input: SignUpInput): Promise<User> {
  return toUser(await apiRequest('/api/auth/signup', { method: 'POST', body: input }))
}

export async function logIn(input: LogInInput): Promise<User> {
  return toUser(await apiRequest('/api/auth/login', { method: 'POST', body: input }))
}

export async function logOut(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST' })
}

export async function updateProfile(changes: ProfileChanges): Promise<User> {
  const body = {
    ...(changes.name === undefined ? {} : { name: changes.name }),
    ...(changes.upiId === undefined ? {} : { upi_id: changes.upiId }),
  }
  return toUser(await apiRequest('/api/me', { method: 'PATCH', body }))
}

function toUser(data: unknown): User {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('id' in data && typeof data.id === 'string') ||
    !('name' in data && typeof data.name === 'string') ||
    !('email' in data && typeof data.email === 'string') ||
    !('upi_id' in data && (typeof data.upi_id === 'string' || data.upi_id === null))
  ) {
    throw new Error('Unexpected user response')
  }
  return { id: data.id, name: data.name, email: data.email, upiId: data.upi_id }
}
