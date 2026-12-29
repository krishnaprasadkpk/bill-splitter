import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BillPhotoPicker } from './BillPhotoPicker'

function renderPicker({ touch }: { touch: boolean }) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: touch && query === '(pointer: coarse)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  )
  const onPhoto = vi.fn()
  const openPicker = vi.spyOn(HTMLInputElement.prototype, 'click').mockReturnValue(undefined)
  render(
    <BillPhotoPicker variant="dashed" onPhoto={onPhoto}>
      Scan a bill photo
    </BillPhotoPicker>,
  )
  return { user: userEvent.setup(), onPhoto, openPicker }
}

describe('BillPhotoPicker', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks on phones whether to take a photo or pick one, every time', async () => {
    const { user, onPhoto, openPicker } = renderPicker({ touch: true })

    await user.click(screen.getByRole('button', { name: 'Scan a bill photo' }))
    const sheet = screen.getByRole('dialog', { name: 'Add bill photo' })
    expect(screen.getByRole('button', { name: 'Take photo' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Take photo' }))
    expect(sheet).not.toBeInTheDocument()
    expect(openPicker.mock.contexts[0]).toBe(screen.getByLabelText('Bill photo from camera'))
    expect(screen.getByLabelText('Bill photo from camera')).toHaveAttribute(
      'capture',
      'environment',
    )

    await user.click(screen.getByRole('button', { name: 'Scan a bill photo' }))
    await user.click(screen.getByRole('button', { name: 'Choose from gallery' }))
    expect(openPicker.mock.contexts[1]).toBe(screen.getByLabelText('Bill photo'))

    const photo = new File(['bill'], 'bill.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('Bill photo from camera'), photo)
    expect(onPhoto).toHaveBeenCalledWith(photo)
  })

  it('closes the choice with Cancel, Escape or a tap outside', async () => {
    const { user, openPicker } = renderPicker({ touch: true })
    const scanButton = screen.getByRole('button', { name: 'Scan a bill photo' })

    await user.click(scanButton)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(scanButton)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(scanButton)
    const backdrop = screen.getByRole('dialog').parentElement
    if (!backdrop) throw new Error('sheet has no backdrop')
    await user.click(backdrop)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(openPicker).not.toHaveBeenCalled()
  })

  it('opens the file picker straight away on computers', async () => {
    const { user, openPicker } = renderPicker({ touch: false })

    await user.click(screen.getByRole('button', { name: 'Scan a bill photo' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(openPicker.mock.contexts[0]).toBe(screen.getByLabelText('Bill photo'))
  })
})
