import { useContext } from 'react'
import { BillContext } from './billContext'

export function useBill() {
  const context = useContext(BillContext)
  if (!context) {
    throw new Error('useBill must be used inside <BillProvider>')
  }
  return context
}
