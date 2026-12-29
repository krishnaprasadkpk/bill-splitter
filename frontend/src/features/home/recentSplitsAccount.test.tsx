import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { stubAuthApi } from '@/test/fakeAuthApi'
import { renderApp } from '@/test/renderApp'

const krish = { id: 'u1', name: 'Krish', email: 'krish@example.com', upi_id: null }

function bill(title: string, total: string) {
  return {
    title,
    mode: 'equal',
    total,
    friends: [
      { id: 'a', name: 'Alice' },
      { id: 'b', name: 'Bob' },
    ],
    payerId: 'a',
    items: [],
    adjustments: [],
    customAmounts: {},
    receivedPayments: {},
  }
}

const recentList = () => within(screen.getByRole('region', { name: 'Recent splits' }))

describe('Recent splits', () => {
  it('shows the splits saved to the account', async () => {
    stubAuthApi(krish, [{ id: 's1', bill: bill('Goa trip', '600') }])
    renderApp()

    expect(await screen.findByRole('button', { name: /^Goa trip/ })).toHaveTextContent('₹600.00')
  })

  it('moves guest splits into the account on sign-in', async () => {
    localStorage.setItem(
      'bill-splitter:recent:v1',
      JSON.stringify([{ id: 'g1', bill: bill('Movie night', '400') }]),
    )
    const fetchMock = stubAuthApi(krish)
    renderApp()

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => url === '/api/splits')).toBe(true)
    })
    expect(await screen.findByRole('button', { name: /^Movie night/ })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/splits/g1',
      expect.objectContaining({ method: 'PUT' }),
    )
    expect(localStorage.getItem('bill-splitter:recent:v1')).toBe('[]')
  })

  it('deletes a split and brings it back with Undo', async () => {
    const fetchMock = stubAuthApi(krish, [
      { id: 's1', bill: bill('Goa trip', '600') },
      { id: 's2', bill: bill('Lunch', '300') },
    ])
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: 'Delete Goa trip' }))
    expect(recentList().queryByText('Goa trip')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/splits/s1',
      expect.objectContaining({ method: 'DELETE' }),
    )

    await user.click(recentList().getByRole('button', { name: 'Undo' }))
    expect(recentList().getByText('Goa trip')).toBeInTheDocument()
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/splits/s1',
        expect.objectContaining({ method: 'PUT' }),
      )
    })
  })

  it('lets guests delete a split kept in this browser', async () => {
    localStorage.setItem(
      'bill-splitter:recent:v1',
      JSON.stringify([{ id: 'g1', bill: bill('Movie night', '400') }]),
    )
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: 'Delete Movie night' }))

    expect(screen.queryByRole('button', { name: /^Movie night/ })).not.toBeInTheDocument()
    expect(localStorage.getItem('bill-splitter:recent:v1')).toBe('[]')
  })
})
