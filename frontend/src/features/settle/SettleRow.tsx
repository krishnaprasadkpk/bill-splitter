import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { formatRupees, type Paise } from '@/domain/money'
import { Button } from '@/shared/ui/Button'
import styles from './SettleUp.module.css'

interface SettleRowProps {
  friendName: string
  payerName: string
  payerUpiId: string | null
  owes: Paise
  /** Amount the payer marked as received, if any. */
  received: Paise | undefined
  /** Null until the payer's UPI ID is valid. */
  upiLink: string | null
  onReceived: () => void
  onUndo: () => void
}

export function SettleRow({
  friendName,
  payerName,
  payerUpiId,
  owes,
  received,
  upiLink,
  onReceived,
  onUndo,
}: SettleRowProps) {
  const [copyMessage, setCopyMessage] = useState('')
  const amount = formatRupees(owes)

  async function copyDetails() {
    const text = `Pay ${amount} to ${payerName} (${payerUpiId ?? ''}) on UPI`
    try {
      await navigator.clipboard.writeText(text)
      setCopyMessage('Copied')
    } catch {
      setCopyMessage('Could not copy. Long-press the UPI ID above instead.')
    }
  }

  return (
    <li className={styles.row} aria-label={friendName}>
      <div className={styles.heading}>
        <span className={styles.name}>{friendName}</span>
        <span className={styles.amount}>{amount}</span>
      </div>

      {received === undefined ? (
        <>
          {upiLink && payerUpiId && (
            <>
              <details className={styles.qr}>
                <summary>Show QR code</summary>
                <QRCodeSVG
                  value={upiLink}
                  size={208}
                  marginSize={2}
                  title={`UPI QR code: pay ${amount} to ${payerName}`}
                />
                <p>
                  {friendName} scans this to pay {amount} to {payerName} ({payerUpiId}).
                </p>
              </details>
              <div className={styles.actions}>
                <Button variant="secondary" size="small" onClick={() => void copyDetails()}>
                  Copy details
                </Button>
              </div>
              {copyMessage && (
                <p role="status" className={styles.muted}>
                  {copyMessage}
                </p>
              )}
            </>
          )}
          <Button size="small" onClick={onReceived}>
            Mark {amount} as received
          </Button>
        </>
      ) : received === owes ? (
        <div className={styles.actions}>
          <span className={styles.done}>✓ Received</span>
          <Button variant="link" size="small" onClick={onUndo}>
            Undo
          </Button>
        </div>
      ) : (
        <>
          <p className={styles.error}>
            Marked {formatRupees(received)} as received, but the bill changed and {friendName} now
            owes {amount}.
          </p>
          <div className={styles.actions}>
            <Button size="small" onClick={onReceived}>
              Mark {amount} as received
            </Button>
            <Button variant="link" size="small" onClick={onUndo}>
              Undo
            </Button>
          </div>
        </>
      )}
    </li>
  )
}
