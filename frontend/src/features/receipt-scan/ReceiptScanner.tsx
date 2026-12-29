import { Camera } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ADJUSTMENT_LABELS } from '@/features/bill/billReducer'
import { useBill } from '@/features/bill/useBill'
import { toRupeeInput, type Paise } from '@/domain/money'
import { Banner } from '@/shared/ui/Banner'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { BillPhotoPicker } from './BillPhotoPicker'
import { parseReceipt, type ParsedReceipt } from './parseReceipt'
import { canvasToJpeg, enhanceCanvasForOcr, preparePhoto } from './prepareImage'
import { ReceiptReview, type ReviewRow } from './ReceiptReview'
import { recognizeText } from './recognizeText'
import { NotABillError, scanWithAi } from './scanWithAi'
import styles from './ReceiptScanner.module.css'
import { createId } from '@/shared/lib/createId'

type ScanState =
  | { step: 'idle'; notice?: string }
  | { step: 'reading'; progress: number | null }
  | { step: 'review'; rows: ReviewRow[]; total: Paise | null; readOffline: boolean }
  | { step: 'failed'; message: string }

interface ReceiptScannerProps {
  /** A photo picked before this screen opened (from Home); scanning starts with it. */
  initialPhoto?: File | undefined
  /** True while reading or reviewing, so the page can hide its own actions. */
  onBusyChange?: (busy: boolean) => void
  onAdded?: (itemCount: number) => void
}

export function ReceiptScanner({ initialPhoto, onBusyChange, onAdded }: ReceiptScannerProps) {
  const { dispatch } = useBill()
  const [scan, setScan] = useState<ScanState>(() =>
    initialPhoto ? (isImage(initialPhoto) ? READING : NOT_A_PHOTO) : { step: 'idle' },
  )
  const [imageUrl, setImageUrl] = useState<string | null>(() =>
    initialPhoto && isImage(initialPhoto) ? URL.createObjectURL(initialPhoto) : null,
  )
  const scanControllerRef = useRef<AbortController | null>(null)
  const busy = scan.step === 'reading' || scan.step === 'review'

  // Free the photo's memory when it is replaced or the scanner unmounts.
  useEffect(() => {
    if (!imageUrl) return
    return () => {
      URL.revokeObjectURL(imageUrl)
    }
  }, [imageUrl])

  useEffect(() => {
    onBusyChange?.(busy)
  }, [busy, onBusyChange])

  function choosePhoto(file: File) {
    if (!isImage(file)) {
      setScan(NOT_A_PHOTO)
      return
    }
    setImageUrl(URL.createObjectURL(file))
    void readBill(file)
  }

  async function readBill(photo: File) {
    scanControllerRef.current?.abort()
    const controller = new AbortController()
    scanControllerRef.current = controller
    setScan(READING)

    try {
      // Some photos can't be opened by this browser (e.g. HEIC in Chrome on Android). The AI
      // reader can still read the original file; only the offline reader and the photo preview
      // need it opened here.
      const image = await preparePhoto(photo).catch(() => {
        setImageUrl(null)
        return null
      })
      const { receipt, readOffline } = await readWithAiOrOffline(photo, image, controller.signal)
      if (controller.signal.aborted) return
      setScan({
        step: 'review',
        total: receipt.total,
        readOffline,
        rows: receipt.lines.map((line) => ({
          id: createId(),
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
            : error instanceof PhotoNotOpenedError
              ? 'Could not open this photo. Take a new photo with the camera, or pick a JPG or PNG.'
              : 'Could not read the photo. Check your internet connection and try again.',
      })
    }
  }

  /** The AI reader is far more accurate; the in-browser reader keeps scanning usable without it. */
  async function readWithAiOrOffline(
    photo: File,
    image: HTMLCanvasElement | null,
    signal: AbortSignal,
  ): Promise<{ receipt: ParsedReceipt; readOffline: boolean }> {
    try {
      const receipt = await scanWithAi(image ? await canvasToJpeg(image) : photo, signal)
      return { receipt, readOffline: false }
    } catch (error) {
      if (signal.aborted || error instanceof NotABillError) throw error
      if (!image) throw new PhotoNotOpenedError()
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
      notice: `Added ${String(items.length)} ${items.length === 1 ? 'item' : 'items'} from the bill.`,
    })
    onAdded?.(items.length)
  }

  const readInitialPhoto = useEffectEvent(() => {
    if (initialPhoto && isImage(initialPhoto)) void readBill(initialPhoto)
  })

  useEffect(() => {
    readInitialPhoto()
    return () => {
      scanControllerRef.current?.abort()
    }
  }, [])

  return (
    <div className={styles.scanner}>
      {scan.step === 'reading' ? (
        <div className={styles.reading}>
          <label htmlFor="receipt-progress">
            {scan.progress === null
              ? 'Reading the bill…'
              : `AI reader unavailable, reading offline… ${String(Math.round(scan.progress * 100))}%`}
          </label>
          <progress id="receipt-progress" value={scan.progress ?? undefined} max={1} />
          <Button variant="secondary" onClick={cancel}>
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
          <BillPhotoPicker variant="dashed" onPhoto={choosePhoto}>
            <Camera aria-hidden="true" size={20} />
            Scan a bill photo
          </BillPhotoPicker>
          {scan.step === 'failed' ? (
            <Banner tone="danger" role="alert">
              {scan.message}
            </Banner>
          ) : scan.notice ? (
            <Banner tone="success" role="status">
              ✓ {scan.notice}
            </Banner>
          ) : (
            <Hint>
              Lay the bill flat in good light. The photo is sent to Google Gemini to read it, and
              you check every line before it is added.
            </Hint>
          )}
        </>
      )}
    </div>
  )
}

const READING: ScanState = { step: 'reading', progress: null }
const NOT_A_PHOTO: ScanState = {
  step: 'failed',
  message: 'Choose a photo of the bill (JPG or PNG).',
}

function isImage(file: File): boolean {
  return file.type.startsWith('image/')
}

/** Neither this browser nor the AI reader could open the photo. */
class PhotoNotOpenedError extends Error {}
