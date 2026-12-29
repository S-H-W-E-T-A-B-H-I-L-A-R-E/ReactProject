import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { directDebts, netBalances, simplifyDebts } from '../lib/balances.js'
import { expenseSelectors } from './expensesSlice.js'
import { settlementSelectors } from './settlementsSlice.js'

/** Balances are always derived from expenses and settlements, never stored. */
export function useLedger(group) {
  const allExpenses = useSelector(expenseSelectors.selectAll)
  const allSettlements = useSelector(settlementSelectors.selectAll)
  return useMemo(() => {
    const expenses = allExpenses.filter((e) => e.groupId === group?.id)
    const settlements = allSettlements.filter((s) => s.groupId === group?.id)
    const net = netBalances(group?.memberIds ?? [], expenses, settlements)
    return {
      expenses,
      settlements,
      net,
      direct: directDebts(expenses, settlements),
      simplified: simplifyDebts(net),
      total: expenses.reduce((sum, e) => sum + e.amount, 0),
    }
  }, [allExpenses, allSettlements, group])
}
