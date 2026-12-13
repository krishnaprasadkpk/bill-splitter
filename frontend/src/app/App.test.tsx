import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

async function addFriends(user: ReturnType<typeof userEvent.setup>, ...names: string[]) {
  for (const name of names) {
    await user.type(screen.getByLabelText("Friend's name"), `${name}{Enter}`)
  }
}

describe('App', () => {
  it('renders the app heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Bill Splitter' })).toBeInTheDocument()
  })

  it('splits a bill equally and shows who owes the payer', async () => {
    const user = userEvent.setup()
    render(<App />)

    await addFriends(user, 'Alice', 'Bob', 'Carol')
    await user.type(screen.getByLabelText(/Bill total/), '1200')

    const summary = within(screen.getByRole('region', { name: 'Summary' }))
    expect(summary.getByRole('columnheader', { name: 'Pays Alice' })).toBeInTheDocument()
    expect(summary.getByRole('row', { name: /Bob/ })).toHaveTextContent('₹400.00₹400.00')
    expect(summary.getByText('Alice gets back ₹800.00 in total.')).toBeInTheDocument()
  })

  it('splits by items after friends tick what they had', async () => {
    const user = userEvent.setup()
    render(<App />)

    await addFriends(user, 'Alice', 'Bob')
    await user.click(screen.getByLabelText(/By items/))
    await user.click(screen.getByRole('button', { name: '+ Add item' }))
    await user.type(screen.getByLabelText('Item name'), 'Biryani')
    await user.type(screen.getByLabelText('Price'), '500')

    const summary = within(screen.getByRole('region', { name: 'Summary' }))
    expect(summary.getByText('Choose who shared Biryani.')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Bob' }))

    expect(summary.getByRole('row', { name: /Bob/ })).toHaveTextContent('₹500.00₹500.00')
  })

  it('asks for a new payer after the payer is removed', async () => {
    const user = userEvent.setup()
    render(<App />)

    await addFriends(user, 'Alice', 'Bob')
    await user.click(screen.getByRole('button', { name: 'Remove Alice' }))

    expect(screen.getByLabelText('Who paid the bill?')).toHaveValue('')
    expect(screen.getByText('Choose who paid the bill.')).toBeInTheDocument()
  })
})
