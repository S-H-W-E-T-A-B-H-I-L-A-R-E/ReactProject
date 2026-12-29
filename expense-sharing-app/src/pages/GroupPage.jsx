import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'
import BalancePanel from '../components/BalancePanel.jsx'
import MembersPanel from '../components/MembersPanel.jsx'
import NotFound from '../components/NotFound.jsx'
import { Button, ConfirmModal } from '../components/ui.jsx'
import { canEditExpense, deleteExpense } from '../features/expensesSlice.js'
import { useLedger } from '../features/ledger.js'
import { settlementDeleted } from '../features/settlementsSlice.js'
import { useNameOf } from '../features/useNameOf.js'
import { formatMoney } from '../lib/money.js'
import { SPLIT_TYPES } from '../lib/splits.js'

const dayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const formatDate = (date) => dayFormat.format(new Date(date.length === 10 ? `${date}T00:00` : date))

export default function GroupPage() {
  const { groupId } = useParams()
  const me = useSelector((s) => s.auth.userId)
  const group = useSelector((s) => s.groups.entities[groupId])
  const nameOf = useNameOf()
  const ledger = useLedger(group)
  if (!group?.memberIds.includes(me)) return <NotFound what="group" />

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display text-4xl break-words">{group.name}</h1>
          <p className="mt-2 text-lg text-muted">
            {ledger.total > 0 ? `${formatMoney(ledger.total, group.currency)} spent together` : 'Nothing spent yet'}
          </p>
        </div>
        <Button to={`/groups/${group.id}/expenses/new`}>Add an expense</Button>
      </div>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_25rem]">
        <div className="order-2 min-w-0 space-y-10 lg:order-1">
          <Expenses group={group} expenses={ledger.expenses} nameOf={nameOf} me={me} />
          {ledger.settlements.length > 0 && <Payments group={group} settlements={ledger.settlements} nameOf={nameOf} me={me} />}
        </div>
        <div className="order-1 min-w-0 space-y-10 lg:order-2">
          <BalancePanel group={group} ledger={ledger} nameOf={nameOf} me={me} />
          <div className="hidden lg:block"><MembersPanel group={group} net={ledger.net} nameOf={nameOf} me={me} /></div>
        </div>
        <div className="order-3 min-w-0 lg:hidden"><MembersPanel group={group} net={ledger.net} nameOf={nameOf} me={me} /></div>
      </div>
    </>
  )
}

function Expenses({ group, expenses, nameOf, me }) {
  const dispatch = useDispatch()
  const [deleting, setDeleting] = useState(null)
  const money = (amount) => formatMoney(amount, group.currency)

  return (
    <section aria-labelledby="expenses">
      <h2 id="expenses" className="display text-2xl">Expenses</h2>
      {expenses.length === 0 ? (
        <p className="mt-3 border-t border-line pt-4">No expenses yet. Add the first one and choose who shared it.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {expenses.map((e) => (
            <li key={e.id}>
              <details className="group">
                <summary className="flex list-none items-start justify-between gap-4 py-3.5 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 gap-3">
                    <svg viewBox="0 0 12 12" aria-hidden="true" className="mt-2 size-3 shrink-0 text-muted transition-transform group-open:rotate-90">
                      <path d="M4 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    <span className="min-w-0">
                      <span className="block text-lg leading-snug font-semibold break-words">{e.description}</span>
                      <span className="block text-muted">{nameOf(e.paidBy)} paid on {formatDate(e.date)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-lg leading-snug font-semibold tabular-nums">{money(e.amount)}</span>
                    <span className="block text-muted tabular-nums">
                      {me in e.shares ? `your share ${money(e.shares[me])}` : 'not shared by you'}
                    </span>
                  </span>
                </summary>
                <div className="mb-4 ml-6 bg-white px-4 py-3">
                  <p className="mb-1 text-muted">Split {SPLIT_TYPES[e.splitType].toLowerCase()}, added by {nameOf(e.createdBy, true)}</p>
                  <ul>
                    {Object.entries(e.shares).map(([id, share]) => (
                      <li key={id} className="flex justify-between gap-4 py-0.5">
                        <span className="min-w-0 truncate">{nameOf(id)}</span>
                        <span className="tabular-nums">{money(share)}</span>
                      </li>
                    ))}
                  </ul>
                  {canEditExpense(e, me) && (
                    <div className="mt-2 flex gap-2">
                      <Button variant="quiet" className="-ml-2" to={`/groups/${group.id}/expenses/${e.id}`}>Edit</Button>
                      <Button variant="quiet" className="!text-owes" onClick={() => setDeleting(e)}>Delete</Button>
                    </div>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <ConfirmModal
          title="Delete this expense?"
          body={`“${deleting.description}” (${money(deleting.amount)}) will be removed and everyone’s balance will change. It can’t be undone.`}
          action="Delete expense" onClose={() => setDeleting(null)}
          onConfirm={() => { dispatch(deleteExpense(deleting.id)); setDeleting(null) }}
        />
      )}
    </section>
  )
}

function Payments({ group, settlements, nameOf, me }) {
  const dispatch = useDispatch()
  return (
    <section aria-labelledby="payments">
      <h2 id="payments" className="display text-2xl">Payments</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {settlements.map((s) => (
          <li key={s.id} className="flex min-h-14 items-center justify-between gap-4 py-2">
            <span className="min-w-0 break-words">
              <strong>{nameOf(s.from)}</strong> paid <strong>{nameOf(s.to, true)}</strong>{' '}
              <span className="font-semibold tabular-nums">{formatMoney(s.amount, group.currency)}</span>
              <span className="block text-muted">{formatDate(s.createdAt)}</span>
            </span>
            {s.createdBy === me && (
              <Button variant="quiet" aria-label={`Undo payment from ${nameOf(s.from)} to ${nameOf(s.to, true)}`}
                onClick={() => dispatch(settlementDeleted(s.id))}>Undo</Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
