import { useId, useState, type SubmitEvent } from 'react'
import { Navigate } from 'react-router'
import { PATHS } from '@/features/flow/steps'
import { isValidUpiId, normalizeUpiId } from '@/domain/upi'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import type { User } from './authApi'
import { AuthLayout } from './AuthLayout'
import { AUTH_PATHS } from './paths'
import { useAuth } from './useAuth'
import styles from './auth.module.css'

export function AccountPage() {
  const { status, user } = useAuth()
  // Signing out on purpose goes home; landing here signed out goes to the sign-in page.
  const [signingOut, setSigningOut] = useState(false)
  if (status === 'loading') return null
  if (!user) return <Navigate to={signingOut ? PATHS.home : AUTH_PATHS.login} replace />
  return (
    <AccountForm
      user={user}
      onSignOut={() => {
        setSigningOut(true)
      }}
    />
  )
}

function AccountForm({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const { updateProfile, logOut } = useAuth()
  const nameId = useId()
  const upiId = useId()
  const upiHintId = useId()
  const [name, setName] = useState(user.name)
  const [upi, setUpi] = useState(user.upiId ?? '')
  const [result, setResult] = useState<'saved' | 'failed' | null>(null)
  const [busy, setBusy] = useState(false)
  const upiInvalid = upi.trim() !== '' && !isValidUpiId(upi)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (upiInvalid) return
    setBusy(true)
    setResult(null)
    try {
      const changes = {
        name: name.trim(),
        upiId: upi.trim() === '' ? null : normalizeUpiId(upi),
      }
      await updateProfile(changes)
      setName(changes.name)
      setUpi(changes.upiId ?? '')
      setResult('saved')
    } catch {
      setResult('failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogOut() {
    setBusy(true)
    onSignOut()
    try {
      await logOut()
    } catch {
      setResult('failed')
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Your account" subtitle={user.email}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          void handleSubmit(event)
        }}
      >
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
              setResult(null)
            }}
          />
        </Field>
        <Field label="Your UPI ID" htmlFor={upiId}>
          <input
            id={upiId}
            type="text"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@bank"
            aria-invalid={upiInvalid}
            aria-describedby={upiHintId}
            value={upi}
            onChange={(event) => {
              setUpi(event.target.value)
              setResult(null)
            }}
          />
        </Field>
        <p id={upiHintId} className={upiInvalid ? styles.error : styles.hint}>
          {upiInvalid
            ? 'Enter a UPI ID like name@okaxis or 9876543210@ybl.'
            : 'Friends scan a QR with this ID when you pay the bill.'}
        </p>
        {result === 'saved' && (
          <Banner tone="success" role="status">
            ✓ Saved
          </Banner>
        )}
        {result === 'failed' && (
          <Banner tone="danger" role="alert">
            Couldn't save. Check your internet and try again.
          </Banner>
        )}
        <Button type="submit" disabled={busy}>
          Save
        </Button>
      </form>

      <Button
        variant="text"
        disabled={busy}
        onClick={() => {
          void handleLogOut()
        }}
      >
        Sign out
      </Button>
    </AuthLayout>
  )
}
