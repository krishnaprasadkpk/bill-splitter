import { createContext } from 'react'
import type { LogInInput, ProfileChanges, SignUpInput, User } from './authApi'

/** "loading" until the app has asked the server who is signed in. */
export type AuthStatus = 'loading' | 'guest' | 'signedIn'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  signUp: (input: SignUpInput) => Promise<void>
  logIn: (input: LogInInput) => Promise<void>
  logOut: () => Promise<void>
  updateProfile: (changes: ProfileChanges) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
