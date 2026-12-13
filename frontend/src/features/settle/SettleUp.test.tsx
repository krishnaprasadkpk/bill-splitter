import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'

async function setUpBill(user: ReturnType<typeof userEvent.setup>) {
  render(<App />)
  for (const name of ['Alice', 'Bob', 'Carol']) {
    await user.type(screen.getByLabelText("Friend's name"), `${name}{Enter}`)
  }
  await user.type(screen.getByLabelText(/Bill total/), '1200')
}

const upiField = () => screen.getByLabelText("Alice's UPI ID")
const settleRow = (name: string) => within(screen.getByRole('listitem', { name }))

describe('SettleUp', () => {
  it('stays hidden until the split is valid', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText("Friend's name"), 'Alice{Enter}')

    expect(screen.queryByLabelText("Alice's UPI ID")).not.toBeInTheDocument()
  })

  it('explains an invalid UPI ID and shows no QR code', async () => {
    const user = userEvent.setup()
    await setUpBill(user)

    await user.type(upiField(), 'alice')

    expect(upiField()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(/Enter a UPI ID like/)).toBeInTheDocument()
    expect(screen.queryByText('Show QR code')).not.toBeInTheDocument()
  })

  it('shows a QR code for each friend once the UPI ID is valid', async () => {
    const user = userEvent.setup()
    await setUpBill(user)

    await user.type(upiField(), ' Alice@OKAXIS ')

    const bob = settleRow('Bob')
    expect(bob.getByText('₹400.00')).toBeInTheDocument()
    expect(bob.getByTitle('UPI QR code: pay ₹400.00 to Alice')).toBeInTheDocument()
    expect(bob.getByText(/pays? ₹400.00 to Alice \(alice@okaxis\)/)).toBeInTheDocument()
  })

  it('copies payment details to share in a chat', async () => {
    const user = userEvent.setup()
    await setUpBill(user)
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()

    await user.type(upiField(), 'alice@okaxis')
    await user.click(settleRow('Bob').getByRole('button', { name: 'Copy details' }))

    expect(writeText).toHaveBeenCalledWith('Pay ₹400.00 to Alice (alice@okaxis) on UPI')
    expect(settleRow('Bob').getByText('Copied')).toBeInTheDocument()
  })

  it('tracks received payments and lets the payer undo them', async () => {
    const user = userEvent.setup()
    await setUpBill(user)

    await user.click(settleRow('Bob').getByRole('button', { name: 'Mark ₹400.00 as received' }))

    expect(screen.getByText('Received ₹400.00 of ₹800.00')).toBeInTheDocument()
    expect(settleRow('Bob').getByText('✓ Received')).toBeInTheDocument()

    await user.click(settleRow('Bob').getByRole('button', { name: 'Undo' }))

    expect(screen.getByText('Received ₹0.00 of ₹800.00')).toBeInTheDocument()
  })

  it('warns when the bill changes after a payment was marked', async () => {
    const user = userEvent.setup()
    await setUpBill(user)
    await user.click(settleRow('Bob').getByRole('button', { name: 'Mark ₹400.00 as received' }))

    await user.clear(screen.getByLabelText(/Bill total/))
    await user.type(screen.getByLabelText(/Bill total/), '1500')

    expect(
      settleRow('Bob').getByText(/the bill changed and Bob now owes ₹500.00/),
    ).toBeInTheDocument()
    await user.click(settleRow('Bob').getByRole('button', { name: 'Mark ₹500.00 as received' }))
    expect(settleRow('Bob').getByText('✓ Received')).toBeInTheDocument()
  })
})
