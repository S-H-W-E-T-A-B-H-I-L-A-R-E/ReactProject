import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import NotFound from '../components/NotFound.jsx'
import { Button, ErrorText, Field, inputClass } from '../components/ui.jsx'
import { localDate } from '../lib/dates.js'
import { canEditExpense, saveExpense } from '../features/expensesSlice.js'
import { useNameOf } from '../features/useNameOf.js'
import { CURRENCIES, formatMoney, parseAmount, toInput } from '../lib/money.js'
import { allocate, computeShares, SPLIT_TYPES } from '../lib/splits.js'

export default function ExpensePage() {
  const { groupId, expenseId } = useParams()
  const me = useSelector((s) => s.auth.userId)
  const group = useSelector((s) => s.groups.entities[groupId])
  const expense = useSelector((s) => s.expenses.entities[expenseId])

  if (!group?.memberIds.includes(me)) return <NotFound what="group" />
  if (expenseId && (expense?.groupId !== groupId || !canEditExpense(expense, me))) return <NotFound what="expense" />
  return <ExpenseForm key={expenseId ?? 'new'} group={group} expense={expense} me={me} />
}

function ExpenseForm({ group, expense, me }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const nameOf = useNameOf()
  const { symbol } = CURRENCIES[group.currency]

  // Past members stay selectable on expenses they were part of.
  const people = [...new Set([...group.memberIds, ...(expense ? [expense.paidBy, ...Object.keys(expense.shares)] : [])])]

  const [description, setDescription] = useState(expense?.description ?? '')
  const [amountText, setAmountText] = useState(expense ? toInput(expense.amount) : '')
  const [date, setDate] = useState(expense?.date ?? localDate())
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? me)
  const [type, setType] = useState(expense?.splitType ?? 'equal')
  const [included, setIncluded] = useState(expense ? Object.keys(expense.shares) : group.memberIds)
  const [inputs, setInputs] = useState(expense?.inputs ?? {})
  const [tried, setTried] = useState(false)

  const amount = parseAmount(amountText)
  const participants = people.filter((id) => included.includes(id))
  const split = computeShares({ type, amount, participants, inputs })

  const evenInputs = (forType) => {
    const total = forType === 'percent' ? 10000 : amount ?? 0
    const parts = allocate(total, participants.map(() => 1))
    return Object.fromEntries(participants.map((id, i) => [id, total ? toInput(parts[i]) : '']))
  }
  const changeType = (next) => {
    setType(next)
    setInputs(next === 'equal' ? {} : evenInputs(next)) // start from an even split
  }
  const toggle = (id) => {
    setIncluded(included.includes(id) ? included.filter((x) => x !== id) : [...included, id])
    const { [id]: _removed, ...rest } = inputs
    setInputs(rest)
  }

  const errors = {
    description: description.trim() ? '' : 'Say what the expense was for.',
    amount: amount ? '' : 'Enter an amount greater than zero, like 1250 or 99.50.',
    date: date ? '' : 'Choose a date.',
  }
  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean) || !split.shares) return
    dispatch(saveExpense({
      id: expense?.id, groupId: group.id, description: description.trim(), amount, date, paidBy,
      splitType: type, inputs, shares: split.shares,
    }))
    navigate(`/groups/${group.id}`)
  }

  let remaining = ''
  if (type !== 'equal' && amount && split.remaining !== null) {
    const show = (n) => (type === 'percent' ? `${toInput(n)}%` : formatMoney(n, group.currency))
    remaining = split.remaining === 0 ? 'Fully assigned'
      : split.remaining > 0 ? `${show(split.remaining)} left to assign` : `${show(-split.remaining)} too much`
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl">
      <h1 className="display text-4xl">{expense ? 'Edit expense' : 'Add an expense'}</h1>
      <p className="mt-2 text-lg text-muted">{group.name}</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="What was it for?" maxLength={80} autoComplete="off" value={description}
            error={tried && errors.description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <Field label={`Amount (${symbol})`} inputMode="decimal" autoComplete="off" value={amountText}
          error={tried && errors.amount} onChange={(e) => setAmountText(e.target.value)} />
        <Field label="Date" type="date" value={date} error={tried && errors.date} onChange={(e) => setDate(e.target.value)} />
        <Field label="Who paid?" as="select" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {people.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}
        </Field>
      </div>

      <fieldset className="mt-10 border-t border-line pt-6">
        <legend className="sr-only">Split</legend>
        <h2 className="display text-xl" aria-hidden="true">Split</h2>
        <div className="mt-3 grid grid-cols-3 overflow-hidden rounded-md border border-ink">
          {Object.entries(SPLIT_TYPES).map(([key, label]) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center justify-center border-ink bg-white px-2 pt-0.5 text-center leading-tight font-semibold text-ink not-first:border-l has-checked:bg-ink has-checked:text-white has-focus-visible:underline">
              <input type="radio" name="split" className="sr-only" checked={type === key} onChange={() => changeType(key)} />
              {label}
            </label>
          ))}
        </div>

        <ul className="mt-4 divide-y divide-line border-y border-line bg-white">
          {people.map((id) => {
            const on = included.includes(id)
            return (
              <li key={id} className="flex min-h-15 items-center justify-between gap-3 px-4 py-1.5">
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="size-5 shrink-0 accent-ink" checked={on} onChange={() => toggle(id)} />
                  <span className={`truncate pt-0.5 ${on ? 'font-semibold' : 'text-muted'}`}>{nameOf(id)}</span>
                </label>
                {on && type !== 'equal' && (
                  <span className="flex items-center gap-2">
                    {type === 'exact' && <span className="text-muted">{symbol}</span>}
                    <input
                      className={`${inputClass} !w-24 text-right tabular-nums sm:!w-28`} inputMode="decimal" autoComplete="off" placeholder="0"
                      aria-label={`${nameOf(id)}, ${type === 'exact' ? 'amount' : 'percentage'}`}
                      value={inputs[id] ?? ''} onChange={(e) => setInputs({ ...inputs, [id]: e.target.value })}
                    />
                    {type === 'percent' && <span className="text-muted">%</span>}
                  </span>
                )}
                {on && type !== 'exact' && split.shares && (
                  <span className="min-w-20 text-right tabular-nums">{formatMoney(split.shares[id], group.currency)}</span>
                )}
              </li>
            )
          })}
        </ul>
        {type !== 'equal' && (
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            <span role="status" className={split.remaining === 0 ? 'font-semibold text-gets' : 'font-semibold text-owes'}>{remaining}</span>
            <Button variant="quiet" onClick={() => setInputs(evenInputs(type))}>Split evenly</Button>
          </div>
        )}
      </fieldset>

      <div className="mt-6 border-t border-line pt-6">
        {tried && !errors.amount && <ErrorText>{split.error}</ErrorText>}
        <div className="mt-2 flex gap-3">
          <Button type="submit">{expense ? 'Save changes' : 'Add expense'}</Button>
          <Button variant="secondary" to={`/groups/${group.id}`}>Cancel</Button>
        </div>
      </div>
    </form>
  )
}
