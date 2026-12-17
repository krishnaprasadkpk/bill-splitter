import { useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from './authApi'
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<authApi.User | null>(null)

  useEffect(() => {
    let ignore = false
    void authApi
      .fetchCurrentUser()
      // Offline or the API is down: carry on as a guest, the bill splitter still works.
      .catch(() => null)
      .then((current) => {
        if (ignore) return
        setUser(current)
        setStatus(current ? 'signedIn' : 'guest')
      })
    return () => {
      ignore = true
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    function signedIn(next: authApi.User) {
      setUser(next)
      setStatus('signedIn')
    }
    return {
      status,
      user,
      signUp: async (input) => {
        signedIn(await authApi.signUp(input))
      },
      logIn: async (input) => {
        signedIn(await authApi.logIn(input))
      },
      logOut: async () => {
        await authApi.logOut()
        setUser(null)
        setStatus('guest')
      },
      updateProfile: async (changes) => {
        setUser(await authApi.updateProfile(changes))
      },
    }
  }, [status, user])

  return <AuthContext value={value}>{children}</AuthContext>
}
