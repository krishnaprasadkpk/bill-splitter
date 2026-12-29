import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toPaise } from '@/domain/money'
import { renderApp } from '@/test/renderApp'
import { preparePhoto } from './prepareImage'
import { recognizeText } from './recognizeText'
import { NotABillError, scanWithAi } from './scanWithAi'

// Real OCR needs a browser worker and model download; the parser has its own tests.
vi.mock('./recognizeText', () => ({ recognizeText: vi.fn() }))
// Canvas image processing is not available in jsdom.
vi.mock('./prepareImage', () => ({
  preparePhoto: vi.fn(),
  canvasToJpeg: vi.fn(() => Promise.resolve(new Blob(['jpeg']))),
  enhanceCanvasForOcr: vi.fn((canvas: HTMLCanvasElement) => canvas),
}))
vi.mock('./scanWithAi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./scanWithAi')>()),
  scanWithAi: vi.fn(),
}))

const RECEIPT_TEXT = `Paneer Tikka 2 250.00 500.00
Butter Naan 4 40.00 160.00
Table No 7
CGST @2.5% 16.50
Grand Total 676.50`

const photo = new File(['fake image'], 'bill.jpg', { type: 'image/jpeg' })

/** Picks a photo on Home, which opens the bill step and starts reading it straight away. */
async function scanFromHome() {
  const user = userEvent.setup()
  renderApp()
  await user.upload(screen.getByLabelText('Bill photo'), photo)
  return user
}

describe('ReceiptScanner', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:bill')
    URL.revokeObjectURL = vi.fn()
    vi.mocked(preparePhoto).mockResolvedValue(document.createElement('canvas'))
    // By default the API is unreachable, so scans fall back to the offline reader.
    vi.mocked(scanWithAi).mockRejectedValue(new TypeError('Failed to fetch'))
  })

  it('reads the bill offline when the AI reader is unavailable, then adds the reviewed lines', async () => {
    vi.mocked(recognizeText).mockResolvedValue(RECEIPT_TEXT)
    const user = await scanFromHome()

    expect(preparePhoto).toHaveBeenCalledWith(photo)
    const review = within(await screen.findByRole('region', { name: 'Check the lines' }))
    expect(review.getByRole('alert')).toHaveTextContent(/read offline and probably has mistakes/)
    expect(review.getByLabelText('Name of line 1')).toHaveValue('Paneer Tikka')
    expect(review.getByLabelText('Price of line 2')).toHaveValue('160.00')
    expect(review.getByLabelText('Type of line 3')).toHaveValue('tax')
    expect(review.getByText('✓ Matches the bill total of ₹676.50')).toBeInTheDocument()

    // Fixing a misread price is reflected in the total check straight away.
    await user.clear(review.getByLabelText('Price of line 2'))
    await user.type(review.getByLabelText('Price of line 2'), '150')
    expect(review.getByText(/difference ₹10\.00/)).toBeInTheDocument()

    await user.click(review.getByRole('button', { name: 'Add 3 lines to the bill' }))

    expect(screen.getByRole('heading', { name: "Who's splitting?" })).toBeInTheDocument()
    for (const name of ['Alice', 'Bob']) {
      await user.type(screen.getByLabelText('Add a person'), `${name}{Enter}`)
    }
    await user.click(screen.getByRole('button', { name: 'Continue with 2 people' }))

    const items = within(screen.getByRole('list', { name: 'Items' }))
    expect(items.getByRole('listitem', { name: 'Paneer Tikka' })).toHaveTextContent('₹500.00')
    expect(items.getByRole('listitem', { name: 'Butter Naan' })).toHaveTextContent('₹150.00')
    expect(screen.getByLabelText('CGST @2.5%')).toHaveValue('16.50')
  })

  it('leaves out lines the user unticks', async () => {
    vi.mocked(recognizeText).mockResolvedValue(RECEIPT_TEXT)
    const user = await scanFromHome()

    await user.click(await screen.findByLabelText('Include line 3'))
    await user.click(screen.getByRole('button', { name: 'Add 2 lines to the bill' }))
    await user.type(screen.getByLabelText('Add a person'), 'Alice{Enter}')
    await user.type(screen.getByLabelText('Add a person'), 'Bob{Enter}')
    await user.click(screen.getByRole('button', { name: 'Continue with 2 people' }))

    expect(screen.queryByLabelText('CGST @2.5%')).not.toBeInTheDocument()
  })

  it('uses the AI reader when it is available', async () => {
    vi.mocked(scanWithAi).mockResolvedValue({
      lines: [{ kind: 'item', label: 'Appam + Egg', amount: toPaise(18000) }],
      total: toPaise(18000),
    })
    await scanFromHome()

    const review = within(await screen.findByRole('region', { name: 'Check the lines' }))
    expect(review.getByLabelText('Name of line 1')).toHaveValue('Appam + Egg')
    expect(review.getByLabelText('Price of line 1')).toHaveValue('180.00')
    expect(review.queryByRole('alert')).not.toBeInTheDocument()
    expect(recognizeText).not.toHaveBeenCalled()
  })

  it('does not retry offline when the AI says the photo is not a bill', async () => {
    vi.mocked(scanWithAi).mockRejectedValue(new NotABillError())
    await scanFromHome()

    expect(await screen.findByRole('alert')).toHaveTextContent('does not look like a bill')
    expect(recognizeText).not.toHaveBeenCalled()
  })

  it('explains what to do when the photo cannot be read', async () => {
    vi.mocked(recognizeText).mockRejectedValue(new Error('network'))
    await scanFromHome()

    expect(await screen.findByRole('alert')).toHaveTextContent(/check your internet connection/i)
    expect(screen.getByRole('button', { name: /Scan a bill photo/ })).toBeInTheDocument()
  })

  it('sends the original photo to the AI reader when the browser cannot open it', async () => {
    vi.mocked(preparePhoto).mockRejectedValue(new Error('The source image could not be decoded.'))
    vi.mocked(scanWithAi).mockResolvedValue({
      lines: [{ kind: 'item', label: 'Masala Dosa', amount: toPaise(12000) }],
      total: toPaise(12000),
    })
    await scanFromHome()

    const review = within(await screen.findByRole('region', { name: 'Check the lines' }))
    expect(review.getByLabelText('Name of line 1')).toHaveValue('Masala Dosa')
    expect(scanWithAi).toHaveBeenCalledWith(photo, expect.any(AbortSignal))
    // The browser can't show it either, so there is no broken preview.
    expect(review.queryByText('Show photo')).not.toBeInTheDocument()
  })

  it('asks for another photo when neither the browser nor the AI reader can open it', async () => {
    vi.mocked(preparePhoto).mockRejectedValue(new Error('The source image could not be decoded.'))
    await scanFromHome()

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not open this photo/i)
    expect(recognizeText).not.toHaveBeenCalled()
  })
})
