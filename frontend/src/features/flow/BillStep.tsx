import { useCallback, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { SplitMode } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { ReceiptScanner } from '@/features/receipt-scan/ReceiptScanner'
import { parseRupees } from '@/domain/money'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { ChoiceChip } from '@/shared/ui/ChoiceChip'
import { Field } from '@/shared/ui/Field'
import { MoneyInput } from '@/shared/ui/MoneyInput'
import { nextPath } from './steps'
import { StepLayout } from './StepLayout'
import styles from './flow.module.css'

const MODES: { value: SplitMode; label: string }[] = [
  { value: 'itemized', label: 'By items' },
  { value: 'equal', label: 'Equally' },
  { value: 'custom', label: 'Custom amounts' },
]

export function BillStep() {
  const { state, dispatch } = useBill()
  const navigate = useNavigate()
  const location = useLocation()
  const [initialPhoto] = useState(() => readPhoto(location.state))
  const [scanning, setScanning] = useState(Boolean(initialPhoto))
  const next = nextPath(state.mode, 'bill')
  const total = parseRupees(state.total)
  const totalMissing = state.mode !== 'itemized' && (total === null || total === 0)

  const handleBusyChange = useCallback(
    (busy: boolean) => {
      setScanning(busy)
      // Drop the photo from history so going back here later does not rescan it.
      if (busy && initialPhoto) void navigate('.', { replace: true, state: null })
    },
    [initialPhoto, navigate],
  )

  return (
    <StepLayout
      step="bill"
      title={scanning ? 'Scan the bill' : "What's the bill?"}
      subtitle={scanning ? undefined : 'Name it and choose how to split.'}
      actions={
        !scanning && (
          <ActionBar>
            <Button
              disabled={totalMissing}
              onClick={() => {
                void navigate(next)
              }}
            >
              {totalMissing
                ? 'Enter the bill total to continue'
                : state.mode === 'itemized' && state.items.length === 0
                  ? 'Skip, add items by hand'
                  : 'Continue'}
            </Button>
          </ActionBar>
        )
      }
    >
      {!scanning && (
        <>
          <Field label="Bill name (optional)" htmlFor="bill-title">
            <input
              id="bill-title"
              placeholder="Dinner at Paragon"
              maxLength={60}
              value={state.title}
              onChange={(event) => {
                dispatch({ type: 'titleChanged', title: event.target.value })
              }}
            />
          </Field>

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>How do you want to split?</legend>
            <div className={styles.chips}>
              {MODES.map((mode) => (
                <ChoiceChip
                  key={mode.value}
                  type="radio"
                  name="split-mode"
                  value={mode.value}
                  checked={state.mode === mode.value}
                  onChange={() => {
                    dispatch({ type: 'modeChanged', mode: mode.value })
                  }}
                >
                  {mode.label}
                </ChoiceChip>
              ))}
            </div>
          </fieldset>
        </>
      )}

      {state.mode === 'itemized' ? (
        <ReceiptScanner
          initialPhoto={initialPhoto}
          onBusyChange={handleBusyChange}
          onAdded={() => {
            void navigate(next)
          }}
        />
      ) : (
        <MoneyInput
          id="bill-total"
          label="Bill total (including tax and tip)"
          value={state.total}
          onChange={(value) => {
            dispatch({ type: 'totalChanged', total: value })
          }}
        />
      )}
    </StepLayout>
  )
}

function readPhoto(state: unknown): File | undefined {
  if (typeof state !== 'object' || state === null || !('photo' in state)) return undefined
  return state.photo instanceof File ? state.photo : undefined
}
