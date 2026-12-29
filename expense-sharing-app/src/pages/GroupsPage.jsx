import { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { Button, ErrorText, Field } from '../components/ui.jsx'
import { expenseSelectors } from '../features/expensesSlice.js'
import { groupSelectors, joinGroup } from '../features/groupsSlice.js'
import { settlementSelectors } from '../features/settlementsSlice.js'
import { netBalances } from '../lib/balances.js'
import { formatMoney } from '../lib/money.js'

export default function GroupsPage() {
  const me = useSelector((s) => s.auth.userId)
  const users = useSelector((s) => s.users.entities)
  const allGroups = useSelector(groupSelectors.selectAll)
  const expenses = useSelector(expenseSelectors.selectAll)
  const settlements = useSelector(settlementSelectors.selectAll)

  const groups = useMemo(() => allGroups
    .filter((g) => g.memberIds.includes(me))
    .map((g) => ({
      ...g,
      mine: netBalances(
        g.memberIds,
        expenses.filter((e) => e.groupId === g.id),
        settlements.filter((s) => s.groupId === g.id),
      )[me],
    })), [allGroups, expenses, settlements, me])

  const totals = {}
  groups.forEach((g) => { totals[g.currency] = (totals[g.currency] ?? 0) + g.mine })
  const open = Object.entries(totals).filter(([, amount]) => amount !== 0)

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-4xl">Your groups</h1>
            {groups.length > 0 && (
              <p className="mt-2 text-lg">
                {open.length === 0 ? 'You’re settled up overall.' : open.map(([currency, amount], i) => (
                  <span key={currency}>
                    {i > 0 && ', and '}
                    {i === 0 ? 'Overall you ' : 'you '}
                    <strong className={amount > 0 ? 'text-gets' : 'text-owes'}>
                      {amount > 0 ? 'get back' : 'owe'} {formatMoney(Math.abs(amount), currency)}
                    </strong>
                  </span>
                ))}
              </p>
            )}
          </div>
          <Button to="/groups/new">Create a group</Button>
        </div>

        {groups.length === 0 ? (
          <p className="mt-8 max-w-prose border-t border-line pt-6 text-lg">
            You’re not in any groups yet. Create one for a trip, a flat or a dinner, then add the people you share costs with.
          </p>
        ) : (
          <ul className="mt-8 divide-y divide-line border-y border-line bg-white">
            {groups.map((g) => (
              <li key={g.id}>
                <Link to={`/groups/${g.id}`} className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-[#f9f9fd] sm:px-5">
                  <span className="min-w-0">
                    <span className="block truncate text-xl font-semibold">{g.name}</span>
                    <span className="block truncate text-muted">
                      {g.memberIds.map((id) => (id === me ? 'You' : users[id].name)).join(', ')}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {g.mine === 0 ? <span className="text-muted">settled</span> : (
                      <span className={g.mine > 0 ? 'text-gets' : 'text-owes'}>
                        <span className="block">{g.mine > 0 ? 'you get back' : 'you owe'}</span>
                        <span className="block text-xl font-semibold tabular-nums">{formatMoney(Math.abs(g.mine), g.currency)}</span>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <JoinForm />
    </div>
  )
}

function JoinForm() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const result = dispatch(joinGroup(code))
    if (result.error) setError(result.error)
    else navigate(`/groups/${result.groupId}`)
  }
  return (
    <form onSubmit={submit} className="space-y-4 border-t-2 border-ink pt-4">
      <h2 className="display text-xl">Join a group</h2>
      <Field
        label="Group code" required maxLength={6} autoComplete="off" autoCapitalize="characters"
        hint="Any member can find it on the group’s page. Works for groups made in this browser."
        value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError('') }}
      />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="secondary">Join group</Button>
    </form>
  )
}
