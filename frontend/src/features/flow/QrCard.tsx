import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { formatRupees, type Paise } from '@/domain/money'
import { Button } from '@/shared/ui/Button'
import styles from './flow.module.css'

interface QrCardProps {
  friendName: string
  payerName: string
  payerUpiId: string
  upiLink: string
  owes: Paise
  onReceived: () => void
}

/** Shown on the payer's phone; the friend scans it with any UPI app. Always dark on white. */
export function QrCard({
  friendName,
  payerName,
  payerUpiId,
  upiLink,
  owes,
  onReceived,
}: QrCardProps) {
  const [copyMessage, setCopyMessage] = useState('')
  const amount = formatRupees(owes)

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(`Pay ${amount} to ${payerName} (${payerUpiId}) on UPI`)
      setCopyMessage('Copied')
    } catch {
      setCopyMessage('Could not copy. Long-press the UPI ID instead.')
    }
  }

  return (
    <div className={styles.qrCard}>
      <div className={styles.qrFrame}>
        <QRCodeSVG
          value={upiLink}
          size={208}
          marginSize={2}
          bgColor="#FFFFFF"
          fgColor="#000000"
          role="img"
          aria-label={`UPI QR code: ${friendName} pays ${amount} to ${payerName}`}
        />
      </div>
      <p className={styles.caption}>
        {friendName} scans this to pay {amount} to {payerName} ({payerUpiId})
      </p>
      <Button variant="secondary" onClick={() => void copyDetails()}>
        Copy details
      </Button>
      {copyMessage && (
        <p role="status" className={styles.caption}>
          {copyMessage}
        </p>
      )}
      <Button onClick={onReceived}>Mark {amount} received</Button>
    </div>
  )
}
