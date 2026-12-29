import { Navigate, Route, Routes } from 'react-router'
import { AccountPage } from '@/features/auth/AccountPage'
import { AuthPage } from '@/features/auth/AuthPage'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { AUTH_PATHS } from '@/features/auth/paths'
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
import { SplitSync } from '@/features/home/SplitSync'

export function App({ initialState }: { initialState?: BillState }) {
  return (
    <AuthProvider>
      <BillProvider {...(initialState ? { initialState } : {})}>
        <SplitSync />
        <Routes>
          <Route path={PATHS.home} element={<HomePage />} />
          <Route path={PATHS.bill} element={<BillStep />} />
          <Route path={PATHS.people} element={<PeopleStep />} />
          <Route path={PATHS.items} element={<ItemsRoute />} />
          <Route path={PATHS.summary} element={<SummaryStep />} />
          <Route path={PATHS.settle} element={<SettleStep />} />
          <Route path={AUTH_PATHS.login} element={<AuthPage key="login" mode="login" />} />
          <Route path={AUTH_PATHS.signup} element={<AuthPage key="signup" mode="signup" />} />
          <Route path={AUTH_PATHS.account} element={<AccountPage />} />
          <Route path="*" element={<Navigate to={PATHS.home} replace />} />
        </Routes>
      </BillProvider>
    </AuthProvider>
  )
}

/** Itemized bills assign items here, custom splits type amounts, equal splits skip it. */
function ItemsRoute() {
  const { state } = useBill()
  if (state.mode === 'itemized') return <ItemsStep />
  if (state.mode === 'custom') return <AmountsStep />
  return <Navigate to={PATHS.summary} replace />
}
