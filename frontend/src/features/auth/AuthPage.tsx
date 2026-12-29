import { useId, useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { PATHS } from '@/features/flow/steps'
import { ApiError } from '@/shared/lib/api'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { AuthLayout } from './AuthLayout'
import { AUTH_PATHS } from './paths'
import { useAuth } from './useAuth'
import styles from './auth.module.css'

type Mode = 'login' | 'signup'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INVALID_EMAIL = 'Enter a valid email, like name@gmail.com.'

export function AuthPage({ mode }: { mode: Mode }) {
  const auth = useAuth()
  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()
  const passwordHintId = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const isSignup = mode === 'signup'

  // Also where a successful sign-in lands, once the user is set.
  if (auth.status === 'signedIn') return <Navigate to={PATHS.home} replace />

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    // Browsers accept "name@host" without a domain; the API needs a real address.
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError(INVALID_EMAIL)
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (isSignup) await auth.signUp({ name: name.trim(), email: email.trim(), password })
      else await auth.logIn({ email: email.trim(), password })
    } catch (caught) {
      setError(messageFor(caught))
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title={isSignup ? 'Create your account' : 'Welcome back'}
      subtitle={
        isSignup
          ? 'Save your name and UPI ID once, and use them in every split.'
          : 'Sign in to use your saved UPI ID.'
      }
    >
      <form
        className={styles.form}
        onSubmit={(event) => {
          void handleSubmit(event)
        }}
      >
        {isSignup && (
          <Field label="Your name" htmlFor={nameId}>
            <input
              id={nameId}
              type="text"
              autoComplete="name"
              required
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
              }}
            />
          </Field>
        )}
        <Field label="Email" htmlFor={emailId}>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            aria-invalid={error === INVALID_EMAIL}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (error === INVALID_EMAIL) setError(null)
            }}
          />
        </Field>
        <Field label="Password" htmlFor={passwordId}>
          <input
            id={passwordId}
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            required
            minLength={isSignup ? 8 : undefined}
            maxLength={128}
            aria-describedby={isSignup ? passwordHintId : undefined}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
            }}
          />
        </Field>
        {isSignup && (
          <p id={passwordHintId} className={styles.hint}>
            At least 8 characters.
          </p>
        )}
        {error && (
          <Banner tone="danger" role="alert">
            {error}
          </Banner>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
        </Button>
      </form>

      <p className={styles.switch}>
        {isSignup ? (
          <>
            Already have an account? <Link to={AUTH_PATHS.login}>Sign in</Link>
          </>
        ) : (
          <>
            New here? <Link to={AUTH_PATHS.signup}>Create an account</Link>
          </>
        )}
      </p>
    </AuthLayout>
  )
}

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return "Couldn't reach the server. Check your internet."
  switch (error.status) {
    case 401:
      return 'Wrong email or password.'
    case 409:
      return 'An account with this email already exists. Sign in instead.'
    case 422:
      return 'Check your name, email, and password, then try again.'
    default:
      return 'Something went wrong on our side. Try again in a moment.'
  }
}
