import { computeSplit } from '@/features/bill/computeSplit'
import { useBill } from '@/features/bill/useBill'
import { formatRupees } from '@/domain/money'
import { Card } from '@/shared/ui/Card'
import { Hint } from '@/shared/ui/Hint'
import styles from './SplitSummary.module.css'

export function SplitSummary() {
  const { state } = useBill()
  const outcome = computeSplit(state)

  return (
    <Card title="Summary">
      {!outcome.ok ? (
        <div role="status">
          <Hint>Finish these to see the split:</Hint>
          <ul className={styles.problems}>
            {outcome.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Friend</th>
                <th scope="col">Share</th>
                <th scope="col">Pays {outcome.payer.name}</th>
              </tr>
            </thead>
            <tbody>
              {outcome.rows.map((row) => (
                <tr key={row.friend.id}>
                  <th scope="row">
                    {row.friend.name}
                    {row.lines.length > 0 && (
                      <small className={styles.breakdown}>
                        {row.lines
                          .map((line) => `${line.label} ${formatRupees(line.amount)}`)
                          .join(' · ')}
                      </small>
                    )}
                  </th>
                  <td>{formatRupees(row.share)}</td>
                  <td>
                    {row.friend.id === outcome.payer.id ? 'Paid the bill' : formatRupees(row.owes)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{formatRupees(outcome.total)}</td>
                <td>{formatRupees(outcome.payerReceives)}</td>
              </tr>
            </tfoot>
          </table>
          <Hint>
            {outcome.payer.name} gets back {formatRupees(outcome.payerReceives)} in total.
          </Hint>
        </>
      )}
    </Card>
  )
}
