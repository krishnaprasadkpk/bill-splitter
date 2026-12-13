import { Navigate, Route, Routes } from 'react-router'
import { BillProvider } from '@/features/bill/BillProvider'
import type { BillState } from '@/features/bill/billTypes'
import { useBill } from '@/features/bill/useBill'
import { AmountsStep } from '@/features/flow/AmountsStep'
import { BillStep } from '@/features/flow/BillStep'
import { ItemsStep } from '@/features/flow/ItemsStep'
import { PeopleStep } from '@/features/flow/PeopleStep'
import { SettleStep } from '@/features/flow/SettleStep'
import { PATHS } from '@/features/flow/steps'
import { SummaryStep } from '@/features/flow/SummaryStep'
import { HomePage } from '@/features/home/HomePage'

export function App({ initialState }: { initialState?: BillState }) {
  return (
    <BillProvider {...(initialState ? { initialState } : {})}>
      <Routes>
        <Route path={PATHS.home} element={<HomePage />} />
        <Route path={PATHS.bill} element={<BillStep />} />
        <Route path={PATHS.people} element={<PeopleStep />} />
        <Route path={PATHS.items} element={<ItemsRoute />} />
        <Route path={PATHS.summary} element={<SummaryStep />} />
        <Route path={PATHS.settle} element={<SettleStep />} />
        <Route path="*" element={<Navigate to={PATHS.home} replace />} />
      </Routes>
    </BillProvider>
  )
}

/** Itemized bills assign items here, custom splits type amounts, equal splits skip it. */
function ItemsRoute() {
  const { state } = useBill()
  if (state.mode === 'itemized') return <ItemsStep />
  if (state.mode === 'custom') return <AmountsStep />
  return <Navigate to={PATHS.summary} replace />
}
