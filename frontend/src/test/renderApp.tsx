import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { initialBillState } from '@/features/bill/billReducer'
import type { BillState } from '@/features/bill/billTypes'

export function renderApp(path = '/', state?: Partial<BillState>) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App {...(state ? { initialState: { ...initialBillState, ...state } } : {})} />
    </MemoryRouter>,
  )
}
