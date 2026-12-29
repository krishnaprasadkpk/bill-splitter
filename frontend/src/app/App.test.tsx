import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { toPaise } from '@/domain/money'
import { renderApp } from '@/test/renderApp'

const alice = { id: 'a', name: 'Alice' }
const bob = { id: 'b', name: 'Bob' }
const carol = { id: 'c', name: 'Carol' }

async function addPeople(user: ReturnType<typeof userEvent.setup>, ...names: string[]) {
  for (const name of names) {
    await user.type(screen.getByLabelText('Add a person'), `${name}{Enter}`)
  }
}

describe('App flow', () => {
  it('splits a bill equally from Home through to everyone paying', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(screen.getByRole('button', { name: 'or split equally' }))
    expect(screen.getByRole('button', { name: 'Enter the bill total to continue' })).toBeDisabled()
    await user.type(screen.getByLabelText(/Bill total/), '1200')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await addPeople(user, 'Alice', 'Bob', 'Carol')
    // Equal splits skip the items step.
    await user.click(screen.getByRole('button', { name: 'Continue with 3 people' }))

    expect(screen.getByRole('heading', { name: 'Alice gets back' })).toBeInTheDocument()
    expect(screen.getByText('₹800.00')).toBeInTheDocument()
    expect(screen.getByText(/Shares add up to the bill total of ₹1,200.00/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Settle up with UPI' }))

    await user.type(screen.getByLabelText("Alice's UPI ID"), 'alice@okaxis')
    expect(
      screen.getByRole('img', { name: 'UPI QR code: Bob pays ₹400.00 to Alice' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mark ₹400.00 received' }))

    const list = within(screen.getByRole('list', { name: 'Friends to settle with' }))
    expect(within(list.getByRole('listitem', { name: 'Bob' })).getByText('Received')).toBeVisible()
    // The next friend still to pay opens automatically.
    expect(screen.getByRole('img', { name: /Carol pays ₹400.00/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mark ₹400.00 received' }))

    expect(screen.getByRole('heading', { name: /Everyone has paid Alice back/ })).toBeVisible()
    expect(screen.getByText('Received ₹800.00 of ₹800.00')).toBeInTheDocument()
  })

  it('explains what is missing before people can continue', async () => {
    const user = userEvent.setup()
    renderApp('/split/people')

    await addPeople(user, 'Alice')
    expect(screen.getByRole('button', { name: 'Add at least 2 people to continue' })).toBeDisabled()

    await addPeople(user, 'alice')
    expect(screen.getByRole('alert')).toHaveTextContent('alice is already added')

    await user.clear(screen.getByLabelText('Add a person'))
    await addPeople(user, 'Bob', 'Carol')
    // Removing the payer leaves nobody chosen.
    await user.click(screen.getByRole('button', { name: 'Remove Alice' }))
    expect(screen.getByRole('button', { name: 'Choose who paid to continue' })).toBeDisabled()

    await user.click(screen.getByRole('radio', { name: 'Carol' }))
    expect(screen.getByRole('button', { name: 'Continue with 2 people' })).toBeEnabled()
  })

  it('blocks the items step until every item is assigned', async () => {
    const user = userEvent.setup()
    renderApp('/split/items', {
      mode: 'itemized',
      friends: [alice, bob],
      payerId: 'a',
      items: [
        { id: 'i1', name: 'Biryani', amount: '500', portions: { a: 1 } },
        { id: 'i2', name: 'Masala soda', amount: '60', portions: {} },
      ],
    })

    expect(screen.getByText('1 of 2 items assigned')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Assign Masala soda to continue' })).toBeDisabled()
    expect(screen.getByText(/Bill ₹560.00 · ₹60.00 left/)).toBeInTheDocument()

    const soda = within(screen.getByRole('listitem', { name: 'Masala soda' }))
    expect(soda.getByText('⚠ Tap who had this')).toBeInTheDocument()
    await user.click(soda.getByRole('checkbox', { name: 'Bob' }))

    await user.click(screen.getByRole('button', { name: 'See the split' }))
    const bobCard = screen.getByText('Bob').closest('li')
    expect(bobCard).toHaveTextContent('Items ₹60.00')
    expect(screen.getByRole('heading', { name: 'Alice gets back' })).toBeInTheDocument()
  })

  it('asks for custom amounts until they add up to the bill', async () => {
    const user = userEvent.setup()
    renderApp('/split/items', {
      mode: 'custom',
      total: '1000',
      friends: [alice, bob],
      payerId: 'a',
    })

    await user.type(screen.getByLabelText('Alice'), '300')
    expect(screen.getByText('₹700.00 left')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '₹700.00 of the total is not assigned yet' }),
    ).toBeDisabled()

    await user.type(screen.getByLabelText('Bob'), '700')
    await user.click(screen.getByRole('button', { name: 'See the split' }))
    expect(screen.getByRole('region', { name: 'Alice gets back' })).toHaveTextContent('₹700.00')
    expect(screen.getByText('Custom amount')).toBeInTheDocument()
  })

  it('warns when the bill changed after a payment was marked', async () => {
    const user = userEvent.setup()
    renderApp('/split/settle', {
      total: '900',
      friends: [{ ...alice, upiId: 'alice@okaxis' }, bob, carol],
      payerId: 'a',
      receivedPayments: { b: toPaise(25000) },
    })

    const bobRow = within(screen.getByRole('listitem', { name: 'Bob' }))
    expect(bobRow.getByText('Bill changed')).toBeInTheDocument()
    // Bob still owes money, so his row is open first.
    expect(bobRow.getByRole('button', { name: /Bob/ })).toHaveAttribute('aria-expanded', 'true')
    expect(bobRow.getByText(/You marked ₹250.00 as received, but the bill changed/)).toBeVisible()

    await user.click(bobRow.getByRole('button', { name: 'Undo' }))
    expect(bobRow.getByText('Pending')).toBeInTheDocument()
  })

  it('offers to continue a saved split after a reload', async () => {
    const user = userEvent.setup()
    const first = renderApp('/split/people')
    await addPeople(user, 'Alice', 'Bob')
    first.unmount()

    renderApp()
    expect(screen.getByRole('button', { name: 'Continue this split' })).toBeInTheDocument()
    expect(screen.getByText(/2 people/)).toBeInTheDocument()
  })

  it('moves a settled split to Recent splits and keeps it when a new one starts', async () => {
    const user = userEvent.setup()
    renderApp('/', {
      createdAt: '2026-12-13T10:00:00.000Z',
      title: 'Saravana Bhavan',
      total: '900',
      friends: [alice, bob, carol],
      payerId: 'a',
      receivedPayments: { b: toPaise(30000), c: toPaise(30000) },
    })

    expect(screen.queryByRole('button', { name: 'Continue this split' })).not.toBeInTheDocument()
    const recent = within(screen.getByRole('region', { name: 'Recent splits' }))
    expect(recent.getByRole('button', { name: /^Saravana Bhavan/ })).toHaveTextContent(
      '13 Dec · ₹900.00 · 3 people',
    )
    expect(recent.getByText('All settled')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'or split equally' }))
    await user.click(screen.getByRole('link', { name: 'Back' }))
    expect(
      within(screen.getByRole('region', { name: 'Recent splits' })).getByText('Saravana Bhavan'),
    ).toBeInTheDocument()
  })

  it('reopens a recent split that still has payments pending', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      'bill-splitter:recent:v1',
      JSON.stringify([
        {
          id: 'r1',
          bill: {
            title: 'Movie night',
            mode: 'equal',
            total: '600',
            friends: [alice, bob],
            payerId: 'a',
            items: [],
            adjustments: [],
            customAmounts: {},
            receivedPayments: {},
          },
        },
      ]),
    )
    renderApp()

    const row = screen.getByRole('button', { name: /^Movie night/ })
    expect(row).toHaveTextContent('1 pending')
    await user.click(row)

    expect(screen.getByRole('heading', { name: 'Settle up' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Bob' })).toHaveTextContent('₹300.00')
  })
})
