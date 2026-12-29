import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FAKE_PASSWORD, stubAuthApi } from '@/test/fakeAuthApi'
import { renderApp } from '@/test/renderApp'

const krish = { id: 'u1', name: 'Krish', email: 'krish@example.com', upi_id: null }

describe('Accounts', () => {
  it('signs up, saves a UPI ID and signs out', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('link', { name: 'Sign in' }))
    await user.click(screen.getByRole('link', { name: 'Create an account' }))
    await user.type(screen.getByLabelText('Your name'), 'Krish')
    await user.type(screen.getByLabelText('Email'), 'krish@example.com')
    await user.type(screen.getByLabelText('Password'), FAKE_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await user.click(await screen.findByRole('link', { name: 'Your account' }))
    expect(screen.getByText('krish@example.com')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Your UPI ID'), 'not a upi id')
    expect(screen.getByText(/Enter a UPI ID like name@okaxis/)).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Your UPI ID'))
    await user.type(screen.getByLabelText('Your UPI ID'), ' Krish@OkAxis ')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Saved')
    expect(screen.getByLabelText('Your UPI ID')).toHaveValue('krish@okaxis')

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('explains a wrong password and a taken email', async () => {
    stubAuthApi(krish)
    const user = userEvent.setup()
    renderApp('/account')
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    await user.click(await screen.findByRole('link', { name: 'Sign in' }))
    await user.type(screen.getByLabelText('Email'), 'krish@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.')

    await user.click(screen.getByRole('link', { name: 'Create an account' }))
    await user.type(screen.getByLabelText('Your name'), 'Krish')
    await user.type(screen.getByLabelText('Email'), 'KRISH@example.com')
    await user.type(screen.getByLabelText('Password'), FAKE_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('already exists')
  })

  it('asks for a real email before calling the server', async () => {
    const fetchMock = stubAuthApi()
    const user = userEvent.setup()
    renderApp('/signup')

    await user.type(screen.getByLabelText('Your name'), 'Krish')
    await user.type(screen.getByLabelText('Email'), 'K@12345678')
    await user.type(screen.getByLabelText('Password'), FAKE_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalledWith('/api/auth/signup', expect.anything())
  })

  it('sends guests from the account page to sign in', async () => {
    renderApp('/account')

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('fills the payer UPI ID from the account when settling up', async () => {
    stubAuthApi({ ...krish, upi_id: 'krish@okaxis' })
    const user = userEvent.setup()
    renderApp('/split/settle', {
      total: '600',
      friends: [
        { id: 'k', name: 'Krish' },
        { id: 'b', name: 'Bob' },
      ],
      payerId: 'k',
    })

    await user.click(await screen.findByRole('button', { name: 'Use my UPI ID (krish@okaxis)' }))

    expect(screen.getByLabelText("Krish's UPI ID")).toHaveValue('krish@okaxis')
    const bob = within(screen.getByRole('listitem', { name: 'Bob' }))
    expect(bob.getByRole('img', { name: /Bob pays ₹300.00 to Krish/ })).toBeInTheDocument()
  })
})
