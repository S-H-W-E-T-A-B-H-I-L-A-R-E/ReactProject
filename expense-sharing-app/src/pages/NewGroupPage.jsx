import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import PersonForm from '../components/PersonForm.jsx'
import { Button, ErrorText, Field } from '../components/ui.jsx'
import { selectCurrentUser } from '../features/authSlice.js'
import { createGroup } from '../features/groupsSlice.js'
import { CURRENCIES } from '../lib/money.js'

export default function NewGroupPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const me = useSelector(selectCurrentUser)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [members, setMembers] = useState([])
  const [error, setError] = useState('')

  const addPerson = (person) => {
    if (person.email === me.email) return 'You’re already in this group.'
    if (person.email && members.some((m) => m.email === person.email)) return 'Someone with that email is already on the list.'
    setMembers([...members, person])
    return null
  }

  const create = () => {
    if (!name.trim()) return setError('Give the group a name.')
    navigate(`/groups/${dispatch(createGroup({ name, currency, members }))}`, { replace: true })
  }

  return (
    <div className="max-w-2xl">
      <h1 className="display text-4xl">Create a group</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Field label="Group name" placeholder="Goa weekend" maxLength={60} value={name} error={error}
          onChange={(e) => { setName(e.target.value); setError('') }} />
        <Field label="Currency" as="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {Object.entries(CURRENCIES).map(([code, c]) => <option key={code} value={code}>{c.label}</option>)}
        </Field>
      </div>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="display text-xl">Members</h2>
        <ul className="my-4 divide-y divide-line border-y border-line bg-white">
          <li className="px-4 py-3 font-semibold">You</li>
          {members.map((m, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-4 py-1">
              <span className="min-w-0 truncate"><span className="font-semibold">{m.name}</span> <span className="text-muted">{m.email}</span></span>
              <Button variant="quiet" aria-label={`Remove ${m.name}`} onClick={() => setMembers(members.filter((_, at) => at !== i))}>Remove</Button>
            </li>
          ))}
        </ul>
        <PersonForm onAdd={addPerson} />
        <p className="mt-3 text-base text-muted">You can add more people later.</p>
      </section>

      <div className="mt-10 border-t border-line pt-6">
        <ErrorText>{error}</ErrorText>
        <div className="mt-2 flex gap-3">
          <Button onClick={create}>Create group</Button>
          <Button variant="secondary" to="/groups">Cancel</Button>
        </div>
      </div>
    </div>
  )
}
