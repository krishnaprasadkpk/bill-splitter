import { Camera, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AUTH_PATHS } from '@/features/auth/paths'
import { useAuth } from '@/features/auth/useAuth'
import { computeSplit } from '@/features/bill/computeSplit'
import { hasDraftContent } from '@/features/bill/draftStorage'
import type { BillState, SplitMode } from '@/features/bill/billTypes'
import { isSettled, settlementOf } from '@/features/bill/settlement'
import { useBill } from '@/features/bill/useBill'
import { PATHS } from '@/features/flow/steps'
import { formatRupees } from '@/domain/money'
import { AvatarStack, Avatar } from '@/shared/ui/Avatar'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { createId } from '@/shared/lib/createId'
import { Logo } from '@/shared/ui/Logo'
import { StatusChip } from '@/shared/ui/StatusChip'
import styles from './HomePage.module.css'
import type { RecentSplit } from './recentSplits'
import { useRecentSplits } from './useRecentSplits'

export function HomePage() {
  const { state, dispatch } = useBill()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const outcome = computeSplit(state)
  const recent = useRecentSplits()
  const [deleted, setDeleted] = useState<{ split: RecentSplit; wasOpen: boolean } | null>(null)
  const draftSettled = isSettled(state)

  /** Files the open bill under Recent splits, if it got far enough to have shares. */
  function fileOpenBill() {
    if (!settlementOf(state)) return
    const id = state.id ?? createId()
    recent.save({ id, bill: { ...state, id } })
  }

  function start(mode: SplitMode, path: string, photo?: File) {
    fileOpenBill()
    setDeleted(null)
    dispatch({ type: 'billReset', mode, id: createId(), createdAt: new Date().toISOString() })
    void navigate(path, photo ? { state: { photo } } : undefined)
  }

  function reopen(split: RecentSplit) {
    fileOpenBill()
    dispatch({ type: 'billRestored', bill: { ...split.bill, id: split.id } })
    void navigate(settlePathFor(split.bill))
  }

  function remove(split: RecentSplit, wasOpen: boolean) {
    if (wasOpen) dispatch({ type: 'billReset', mode: state.mode })
    recent.remove(split.id)
    setDeleted({ split, wasOpen })
  }

  function undoDelete() {
    if (!deleted) return
    if (deleted.wasOpen) dispatch({ type: 'billRestored', bill: deleted.split.bill })
    else recent.save(deleted.split)
    setDeleted(null)
  }

  // The open bill is shown from memory (it may have changed since it was saved).
  const openRow = draftSettled ? [{ id: state.id ?? 'open', bill: state }] : []
  const recentRows = [...openRow, ...recent.splits.filter((split) => split.id !== state.id)]

  return (
    <main className={styles.home}>
      <header className={styles.header}>
        <Logo />
        <AccountLink />
      </header>

      <div className={styles.intro}>
        <h1 className={styles.title}>
          Split the bill.
          <br />
          Skip the maths.
        </h1>
        <p className={styles.tagline}>Add friends, tick who had what, and everyone pays by UPI.</p>
      </div>

      {hasDraftContent(state) && !draftSettled && (
        <Card as="section" aria-labelledby="draft-title" className={styles.draft}>
          <div className={styles.draftRow}>
            <div>
              <h2 id="draft-title" className={styles.draftTitle}>
                {state.title.trim() || 'Your split in progress'}
              </h2>
              <p className={styles.muted}>
                {outcome.ok
                  ? `${formatRupees(outcome.total)} · ${String(state.friends.length)} people`
                  : `${String(state.friends.length)} people · not finished`}
              </p>
            </div>
            <AvatarStack people={state.friends} />
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              void navigate(outcome.ok ? PATHS.summary : PATHS.bill)
            }}
          >
            Continue this split
          </Button>
        </Card>
      )}

      <section className={styles.hero} aria-labelledby="scan-title">
        <p className={styles.heroEyebrow}>Fastest way · no login needed</p>
        <h2 id="scan-title" className={styles.heroTitle}>
          Scan a bill
        </h2>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Bill photo"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) start('itemized', PATHS.bill, file)
          }}
        />
        <Button
          variant="onAccent"
          onClick={() => {
            fileInputRef.current?.click()
          }}
        >
          <Camera aria-hidden="true" size={20} />
          Scan bill photo
        </Button>
        <div className={styles.heroLinks}>
          <button
            type="button"
            onClick={() => {
              start('equal', PATHS.bill)
            }}
          >
            or split equally
          </button>
          <button
            type="button"
            onClick={() => {
              start('itemized', PATHS.people)
            }}
          >
            Add items by hand
          </button>
        </div>
      </section>

      {(recentRows.length > 0 || recent.failed || deleted) && (
        <section aria-labelledby="recent-title" className={styles.recent}>
          <h2 id="recent-title" className={styles.sectionTitle}>
            Recent splits
          </h2>
          {deleted && (
            <Banner tone="info" role="status" className={styles.deletedBanner}>
              <span>Split deleted.</span>
              <button type="button" className={styles.undoButton} onClick={undoDelete}>
                Undo
              </button>
            </Banner>
          )}
          {recent.failed && (
            <p className={styles.muted}>Couldn't load your saved splits. Check your internet.</p>
          )}
          {recentRows.length > 0 && (
            <ul className={styles.recentList}>
              {recentRows.map((split) => {
                const isOpen = split.bill === state
                return (
                  <RecentSplitRow
                    key={split.id}
                    bill={split.bill}
                    onOpen={() => {
                      if (isOpen) void navigate(settlePathFor(state))
                      else reopen(split)
                    }}
                    onDelete={() => {
                      remove(split, isOpen)
                    }}
                  />
                )
              })}
            </ul>
          )}
        </section>
      )}

      <p className={styles.reassurance}>
        Payments happen in your UPI app. We never touch your money.
      </p>
    </main>
  )
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })

/** Sign-in link for guests, avatar link to the account page once signed in. */
function AccountLink() {
  const { status, user } = useAuth()
  if (status === 'loading') return null
  if (!user) {
    return (
      <Link to={AUTH_PATHS.login} className={styles.signIn}>
        Sign in
      </Link>
    )
  }
  return (
    <Link to={AUTH_PATHS.account} className={styles.accountLink} aria-label="Your account">
      <Avatar person={user} />
    </Link>
  )
}

function settlePathFor(bill: BillState): string {
  return (settlementOf(bill)?.debtors ?? 0) > 0 ? PATHS.settle : PATHS.summary
}

function RecentSplitRow({
  bill,
  onOpen,
  onDelete,
}: {
  bill: BillState
  onOpen: () => void
  onDelete: () => void
}) {
  const summary = settlementOf(bill)
  if (!summary) return null
  const title = bill.title.trim() || 'Bill split'
  const date = bill.createdAt ? dateFormat.format(new Date(bill.createdAt)) : null
  const details = [date, formatRupees(summary.total), `${String(bill.friends.length)} people`]

  return (
    <Card as="li" className={styles.recentRow}>
      <button type="button" className={styles.recentButton} onClick={onOpen}>
        <span className={styles.recentText}>
          <span className={styles.recentTitle}>{title}</span>
          <span className={styles.muted}>{details.filter(Boolean).join(' · ')}</span>
        </span>
        <span className={styles.recentStatus}>
          <AvatarStack people={bill.friends} max={3} />
          {summary.pending === 0 ? (
            <StatusChip tone="success" icon="✓">
              All settled
            </StatusChip>
          ) : (
            <StatusChip tone="warning" icon="◔">
              {summary.pending} pending
            </StatusChip>
          )}
        </span>
      </button>
      <button
        type="button"
        className={styles.deleteButton}
        aria-label={`Delete ${title}`}
        onClick={onDelete}
      >
        <Trash2 aria-hidden="true" size={18} />
      </button>
    </Card>
  )
}
