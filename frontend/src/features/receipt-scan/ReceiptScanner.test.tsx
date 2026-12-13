import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { toPaise } from '@/domain/money'
import { cropPhoto } from './prepareImage'
import { recognizeText } from './recognizeText'
import { NotABillError, scanWithAi } from './scanWithAi'

// Real OCR needs a browser worker and model download; the parser has its own tests.
vi.mock('./recognizeText', () => ({ recognizeText: vi.fn() }))
// Canvas image processing is not available in jsdom.
vi.mock('./prepareImage', () => ({
  cropPhoto: vi.fn(),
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

async function openScanner() {
  const user = userEvent.setup()
  render(<App />)
  for (const name of ['Alice', 'Bob']) {
    await user.type(screen.getByLabelText("Friend's name"), `${name}{Enter}`)
  }
  await user.click(screen.getByLabelText(/By items/))
  return user
}

async function scanPhoto(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText('Bill photo'), photo)
  await user.click(screen.getByRole('button', { name: 'Read this area' }))
}

describe('ReceiptScanner', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:bill')
    URL.revokeObjectURL = vi.fn()
    vi.mocked(cropPhoto).mockResolvedValue(document.createElement('canvas'))
    // By default the API is unreachable, so scans fall back to the offline reader.
    vi.mocked(scanWithAi).mockRejectedValue(new TypeError('Failed to fetch'))
  })

  it('reads the bill offline when the AI reader is unavailable, then adds the reviewed lines', async () => {
    vi.mocked(recognizeText).mockResolvedValue(RECEIPT_TEXT)
    const user = await openScanner()

    await scanPhoto(user)

    expect(cropPhoto).toHaveBeenCalledWith(photo, { x: 0.1, y: 0.1, width: 0.8, height: 0.8 })
    const review = within(await screen.findByRole('region', { name: 'Check the scanned bill' }))
    expect(review.getByRole('alert')).toHaveTextContent(/read offline and probably has mistakes/)
    expect(review.getByLabelText('Name of line 1')).toHaveValue('Paneer Tikka')
    expect(review.getByLabelText('Price of line 2')).toHaveValue('160.00')
    expect(review.getByLabelText('Type of line 3')).toHaveValue('tax')
    expect(review.getByText('✓ Matches the bill total of ₹676.50.')).toBeInTheDocument()

    // Fixing a misread price is reflected in the total check straight away.
    await user.clear(review.getByLabelText('Price of line 2'))
    await user.type(review.getByLabelText('Price of line 2'), '150')
    expect(review.getByText(/difference ₹10\.00/)).toBeInTheDocument()

    await user.click(review.getByRole('button', { name: 'Add 3 lines to the bill' }))

    expect(
      screen.getByText('Added 2 items from the bill. Now tick who had each one.'),
    ).toBeInTheDocument()
    const itemNames = screen.getAllByLabelText('Item name')
    expect(itemNames).toHaveLength(2)
    expect(itemNames[0]).toHaveValue('Paneer Tikka')
    expect(itemNames[1]).toHaveValue('Butter Naan')
    expect(screen.getByLabelText('CGST @2.5%')).toHaveValue('16.50')
  })

  it('leaves out lines the user unticks', async () => {
    vi.mocked(recognizeText).mockResolvedValue(RECEIPT_TEXT)
    const user = await openScanner()

    await scanPhoto(user)
    await user.click(await screen.findByLabelText('Include line 3'))
    await user.click(screen.getByRole('button', { name: 'Add 2 lines to the bill' }))

    expect(screen.queryByLabelText('CGST @2.5%')).not.toBeInTheDocument()
  })

  it('uses the AI reader when it is available', async () => {
    vi.mocked(scanWithAi).mockResolvedValue({
      lines: [{ kind: 'item', label: 'Appam + Egg', amount: toPaise(18000) }],
      total: toPaise(18000),
    })
    const user = await openScanner()

    await scanPhoto(user)

    const review = within(await screen.findByRole('region', { name: 'Check the scanned bill' }))
    expect(review.getByLabelText('Name of line 1')).toHaveValue('Appam + Egg')
    expect(review.getByLabelText('Price of line 1')).toHaveValue('180.00')
    expect(review.queryByRole('alert')).not.toBeInTheDocument()
    expect(recognizeText).not.toHaveBeenCalled()
  })

  it('does not retry offline when the AI says the photo is not a bill', async () => {
    vi.mocked(scanWithAi).mockRejectedValue(new NotABillError())
    const user = await openScanner()

    await scanPhoto(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('does not look like a bill')
    expect(recognizeText).not.toHaveBeenCalled()
  })

  it('explains what to do when the photo cannot be read', async () => {
    vi.mocked(recognizeText).mockRejectedValue(new Error('network'))
    const user = await openScanner()

    await scanPhoto(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(/check your internet connection/i)
    expect(screen.getByRole('button', { name: /Scan a bill photo/ })).toBeInTheDocument()
  })
})
