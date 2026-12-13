import { FriendsSection } from '@/features/friends/FriendsSection'
import { BillProvider } from '@/features/bill/BillProvider'
import { SettleUp } from '@/features/settle/SettleUp'
import { SplitSection } from '@/features/split/SplitSection'
import { SplitSummary } from '@/features/summary/SplitSummary'
import { Hint } from '@/shared/ui/Hint'
import styles from './App.module.css'

export function App() {
  return (
    <BillProvider>
      <main className={styles.app}>
        <header>
          <h1 className={styles.title}>Bill Splitter</h1>
          <Hint>Split shared bills fairly and settle up with UPI.</Hint>
        </header>
        <FriendsSection />
        <SplitSection />
        <SplitSummary />
        <SettleUp />
      </main>
    </BillProvider>
  )
}
