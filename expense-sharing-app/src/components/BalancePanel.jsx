import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { recordSettlement } from '../features/settlementsSlice.js'
import { CURRENCIES, formatMoney, parseAmount, toInput } from '../lib/money.js'
import LevelBars from './LevelBars.jsx'
import { Button, Field, Modal } from './ui.jsx'

export default function BalancePanel({ group, ledger, nameOf, me }) {
  const [simplify, setSimplify] = useState(true)
  const [settling, setSettling] = useState(null)
  const debts = simplify ? ledger.simplified : ledger.direct
  const saved = ledger.direct.length - ledger.simplified.length
  const rows = Object.entries(ledger.net)
    .filter(([id, amount]) => amount !== 0 || group.memberIds.includes(id))
    .map(([id, amount]) => ({ id, name: nameOf(id), amount }))

  return (
    <section aria-labelledby="balances" className="rounded-lg bg-white p-5 sm:p-6">
      <h2 id="balances" className="display text-2xl">Balances</h2>
      <div className="mt-2"><LevelBars rows={rows} currency={group.currency} /></div>

      <div className="mt-4 border-t-2 border-ink pt-4">
        <h3 className="display text-xl">Who pays whom</h3>
        {ledger.direct.length === 0 ? (
          <p className="mt-2">{ledger.expenses.length ? 'Everyone is settled up.' : 'Add an expense and the payments will show here.'}</p>
        ) : (
          <>
            <label className="mt-3 flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" checked={simplify} onChange={(e) => setSimplify(e.target.checked)} />
              <span>
                <span className="font-semibold">Simplify debts</span>
                <span className="block text-base text-muted">
                  {saved > 0
                    ? `${ledger.simplified.length} ${ledger.simplified.length === 1 ? 'payment' : 'payments'} instead of ${ledger.direct.length}. Everyone ends up with the same amount.`
                    : 'This group already needs the fewest payments possible.'}
                </span>
              </span>
            </label>
            <ul className="mt-3 divide-y divide-line">
              {debts.map((d) => (
                <li key={`${d.from}-${d.to}`} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 break-words">
                    <strong>{nameOf(d.from)}</strong> {d.from === me ? 'pay' : 'pays'} <strong>{nameOf(d.to, true)}</strong>{' '}
                    <span className="font-semibold tabular-nums">{formatMoney(d.amount, group.currency)}</span>
                  </span>
                  <Button variant="secondary" className="shrink-0" onClick={() => setSettling(d)}
                    aria-label={`Settle: ${nameOf(d.from)} to ${nameOf(d.to, true)}`}>Settle</Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {settling && <SettleModal debt={settling} group={group} nameOf={nameOf} onClose={() => setSettling(null)} />}
    </section>
  )
}

function SettleModal({ debt, group, nameOf, onClose }) {
  const dispatch = useDispatch()
  const [text, setText] = useState(toInput(debt.amount))
  const [error, setError] = useState('')
  const amount = parseAmount(text)

  const submit = (e) => {
    e.preventDefault()
    if (!amount) return setError('Enter an amount greater than zero.')
    if (amount > debt.amount) return setError(`The most that can be settled here is ${formatMoney(debt.amount, group.currency)}.`)
    dispatch(recordSettlement({ groupId: group.id, from: debt.from, to: debt.to, amount }))
    onClose()
  }

  return (
    <Modal title="Record a payment" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="mb-4"><strong>{nameOf(debt.from)}</strong> paid <strong>{nameOf(debt.to, true)}</strong></p>
        <Field
          label={`Amount (${CURRENCIES[group.currency].symbol})`} inputMode="decimal" autoFocus autoComplete="off"
          value={text} error={error} onChange={(e) => { setText(e.target.value); setError('') }}
          hint={amount && amount < debt.amount
            ? `${formatMoney(debt.amount - amount, group.currency)} will still be owed.`
            : 'Enter less to settle part of it.'}
        />
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Record payment</Button>
        </div>
      </form>
    </Modal>
  )
}
