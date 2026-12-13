import { useEffect, useRef, useState } from 'react'
import { ADJUSTMENT_LABELS } from '@/features/bill/billReducer'
import { useBill } from '@/features/bill/useBill'
import { toRupeeInput, type Paise } from '@/domain/money'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { parseReceipt, type ParsedReceipt } from './parseReceipt'
import { canvasToJpeg, cropPhoto, enhanceCanvasForOcr, type CropArea } from './prepareImage'
import { ReceiptCrop } from './ReceiptCrop'
import { ReceiptReview, type ReviewRow } from './ReceiptReview'
import { recognizeText } from './recognizeText'
import { NotABillError, scanWithAi } from './scanWithAi'
import styles from './ReceiptScanner.module.css'

type ScanState =
  | { step: 'idle'; notice?: string }
  | { step: 'cropping'; photo: File }
  | { step: 'reading'; progress: number | null }
  | { step: 'review'; rows: ReviewRow[]; total: Paise | null; readOffline: boolean }
  | { step: 'failed'; message: string }

export function ReceiptScanner() {
  const { dispatch } = useBill()
  const [scan, setScan] = useState<ScanState>({ step: 'idle' })
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const scanControllerRef = useRef<AbortController | null>(null)

  // Free the photo's memory when it is replaced or the scanner unmounts.
  useEffect(() => {
    if (!imageUrl) return
    return () => {
      URL.revokeObjectURL(imageUrl)
    }
  }, [imageUrl])

  useEffect(
    () => () => {
      scanControllerRef.current?.abort()
    },
    [],
  )

  function choosePhoto(file: File) {
    if (!file.type.startsWith('image/')) {
      setScan({ step: 'failed', message: 'Choose a photo of the bill (JPG or PNG).' })
      return
    }
    setImageUrl(URL.createObjectURL(file))
    setScan({ step: 'cropping', photo: file })
  }

  async function readBill(photo: File, area: CropArea) {
    scanControllerRef.current?.abort()
    const controller = new AbortController()
    scanControllerRef.current = controller
    setScan({ step: 'reading', progress: null })

    try {
      const image = await cropPhoto(photo, area)
      const { receipt, readOffline } = await readWithAiOrOffline(image, controller.signal)
      if (controller.signal.aborted) return
      setScan({
        step: 'review',
        total: receipt.total,
        readOffline,
        rows: receipt.lines.map((line) => ({
          id: crypto.randomUUID(),
          kind: line.kind,
          label: line.label,
          amount: toRupeeInput(line.amount),
          included: true,
        })),
      })
    } catch (error) {
      if (controller.signal.aborted) return
      setScan({
        step: 'failed',
        message:
          error instanceof NotABillError
            ? 'This photo does not look like a bill. Try another photo.'
            : 'Could not read the photo. Check your internet connection and try again.',
      })
    }
  }

  /** The AI reader is far more accurate; the in-browser reader keeps scanning usable without it. */
  async function readWithAiOrOffline(
    image: HTMLCanvasElement,
    signal: AbortSignal,
  ): Promise<{ receipt: ParsedReceipt; readOffline: boolean }> {
    try {
      const receipt = await scanWithAi(await canvasToJpeg(image), signal)
      return { receipt, readOffline: false }
    } catch (error) {
      if (signal.aborted || error instanceof NotABillError) throw error
    }
    setScan({ step: 'reading', progress: 0 })
    const text = await recognizeText(enhanceCanvasForOcr(image), {
      signal,
      onProgress: (progress) => {
        if (!signal.aborted) setScan({ step: 'reading', progress })
      },
    })
    return { receipt: parseReceipt(text), readOffline: true }
  }

  function cancel() {
    scanControllerRef.current?.abort()
    setImageUrl(null)
    setScan({ step: 'idle' })
  }

  function addToBill(rows: ReviewRow[]) {
    const items = rows
      .filter((row) => row.kind === 'item')
      .map((row) => ({ id: row.id, name: row.label.trim(), amount: row.amount }))
    const adjustments = rows.flatMap((row) =>
      row.kind === 'item'
        ? []
        : [
            {
              id: row.id,
              type: row.kind,
              label: row.label.trim() || ADJUSTMENT_LABELS[row.kind],
              amount: row.amount,
            },
          ],
    )
    dispatch({ type: 'receiptImported', items, adjustments })
    setImageUrl(null)
    setScan({
      step: 'idle',
      notice: `Added ${String(items.length)} ${items.length === 1 ? 'item' : 'items'} from the bill. Now tick who had each one.`,
    })
  }

  return (
    <div className={styles.scanner}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Bill photo"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Reset so choosing the same photo again still triggers a scan.
          event.target.value = ''
          if (file) choosePhoto(file)
        }}
      />

      {scan.step === 'cropping' ? (
        imageUrl && (
          <ReceiptCrop
            imageUrl={imageUrl}
            onConfirm={(area) => {
              void readBill(scan.photo, area)
            }}
            onCancel={cancel}
          />
        )
      ) : scan.step === 'reading' ? (
        <div className={styles.reading}>
          <label htmlFor="receipt-progress">
            {scan.progress === null
              ? 'Reading the bill…'
              : `AI reader unavailable, reading offline… ${String(Math.round(scan.progress * 100))}%`}
          </label>
          <progress id="receipt-progress" value={scan.progress ?? undefined} max={1} />
          <Button variant="secondary" size="small" onClick={cancel}>
            Cancel
          </Button>
        </div>
      ) : scan.step === 'review' ? (
        <ReceiptReview
          initialRows={scan.rows}
          receiptTotal={scan.total}
          imageUrl={imageUrl}
          readOffline={scan.readOffline}
          onConfirm={addToBill}
          onCancel={cancel}
        />
      ) : (
        <>
          <Button
            onClick={() => {
              fileInputRef.current?.click()
            }}
          >
            📷 Scan a bill photo
          </Button>
          {scan.step === 'failed' ? (
            <p role="alert" className={styles.error}>
              {scan.message}
            </p>
          ) : scan.notice ? (
            <p role="status" className={styles.notice}>
              {scan.notice}
            </p>
          ) : (
            <Hint>
              For best results, lay the bill flat in good light and fill most of the photo with it.
              The cropped photo is sent to Google Gemini to read it. You can check every line before
              it is added.
            </Hint>
          )}
        </>
      )}
    </div>
  )
}
