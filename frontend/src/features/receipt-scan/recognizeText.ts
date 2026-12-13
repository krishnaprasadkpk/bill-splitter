interface RecognizeOptions {
  /** Called with a value from 0 to 1 while the text is being read. */
  onProgress?: (fraction: number) => void
  signal?: AbortSignal
}

/** Lines Tesseract is less sure of than this (0–100) are usually background noise. */
const MIN_LINE_CONFIDENCE = 30

/**
 * Reads the text in an image with Tesseract.js. Recognition runs in a Web Worker so the page
 * stays responsive, and the library is loaded only when a receipt is scanned to keep the
 * main bundle small. The image never leaves the device; only the English model is downloaded.
 */
export async function recognizeText(
  image: HTMLCanvasElement,
  { onProgress, signal }: RecognizeOptions = {},
): Promise<string> {
  signal?.throwIfAborted()
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    logger: (message) => {
      if (message.status === 'recognizing text') onProgress?.(message.progress)
    },
  })

  // Terminating the worker does not settle a pending job, so cancelling races against it.
  let rejectOnAbort: (reason: unknown) => void = () => undefined
  const aborted = new Promise<never>((_, reject) => {
    rejectOnAbort = reject
  })
  // Mark as handled so an abort before the race starts is not reported as unhandled.
  aborted.catch(() => undefined)
  const handleAbort = () => {
    rejectOnAbort(signal?.reason)
  }
  signal?.addEventListener('abort', handleAbort, { once: true })

  try {
    signal?.throwIfAborted()
    await worker.setParameters({
      // Receipts are one block of rows. Column mode reordered rows in testing; keeping spaces
      // helps separate the price columns.
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: '1',
    })
    const { data } = await Promise.race([worker.recognize(image, {}, { blocks: true }), aborted])
    if (!data.blocks) return data.text
    return data.blocks
      .flatMap((block) => block.paragraphs)
      .flatMap((paragraph) => paragraph.lines)
      .filter((line) => line.confidence >= MIN_LINE_CONFIDENCE)
      .map((line) => line.text.trim())
      .join('\n')
  } finally {
    signal?.removeEventListener('abort', handleAbort)
    await worker.terminate()
  }
}
