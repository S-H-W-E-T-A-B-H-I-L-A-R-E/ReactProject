import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { addMember, groupDeleted, memberRemoved } from '../features/groupsSlice.js'
import { formatMoney } from '../lib/money.js'
import PersonForm from './PersonForm.jsx'
import { Button, ConfirmModal, Modal } from './ui.jsx'

export default function MembersPanel({ group, net, nameOf, me }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const users = useSelector((s) => s.users.entities)
  const [adding, setAdding] = useState(false)
  const [blocked, setBlocked] = useState(null) // member who can't be removed yet
  const [confirming, setConfirming] = useState(false)
  const isCreator = group.createdBy === me

  const add = (person) => {
    const problem = dispatch(addMember(group.id, person))
    if (!problem) setAdding(false)
    return problem
  }
  const remove = (id) => {
    if ((net[id] ?? 0) !== 0) setBlocked(id)
    else dispatch(memberRemoved({ groupId: group.id, userId: id }))
  }
  const leave = () => {
    dispatch(memberRemoved({ groupId: group.id, userId: me }))
    navigate('/groups')
  }

  return (
    <section aria-labelledby="members" className="border-t-2 border-ink pt-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="members" className="display text-xl">Members</h2>
        <Button variant="quiet" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : 'Add a member'}</Button>
      </div>
      {adding && <div className="mt-3 mb-6"><PersonForm onAdd={add} button="Add member" /></div>}
      <ul className="mt-2 divide-y divide-line">
        {group.memberIds.map((id) => (
          <li key={id} className="flex min-h-12 items-center justify-between gap-3">
            <span className="min-w-0 truncate"><span className="font-semibold">{nameOf(id)}</span> <span className="text-muted">{users[id].email}</span></span>
            {isCreator && id !== me && (
              <Button variant="quiet" aria-label={`Remove ${nameOf(id)}`} onClick={() => remove(id)}>Remove</Button>
            )}
          </li>
        ))}
      </ul>
      {!isCreator && (
        <p className="mt-3 text-base text-muted">Only {nameOf(group.createdBy, true)}, who created this group, can remove members.</p>
      )}
      <p className="mt-4">
        Group code: <strong className="font-semibold tracking-wider select-all">{group.code}</strong>
        <span className="block text-base text-muted">Others who use this browser can enter it to join.</span>
      </p>
      <div className="mt-4">
        {isCreator
          ? <Button variant="quiet" className="-ml-2 !text-owes" onClick={() => setConfirming(true)}>Delete group</Button>
          : net[me] === 0
            ? <Button variant="quiet" className="-ml-2" onClick={leave}>Leave group</Button>
            : <p className="text-base text-muted">You can leave once your balance is settled.</p>}
      </div>
      {blocked && (
        <Modal title={`Settle ${nameOf(blocked)}’s balance first`} onClose={() => setBlocked(null)}>
          <p>
            {nameOf(blocked)} {net[blocked] < 0 ? 'owes' : 'is owed'}{' '}
            <strong>{formatMoney(Math.abs(net[blocked] ?? 0), group.currency)}</strong> in this group. Settle every payment
            with their name under “Who pays whom”, then remove them.
          </p>
          <div className="mt-6 flex justify-end"><Button onClick={() => setBlocked(null)}>OK</Button></div>
        </Modal>
      )}
      {confirming && (
        <ConfirmModal
          title={`Delete ${group.name}?`}
          body="This removes the group with all its expenses and payments, for every member. It can’t be undone."
          action="Delete group" onClose={() => setConfirming(false)}
          onConfirm={() => { dispatch(groupDeleted(group.id)); navigate('/groups') }}
        />
      )}
    </section>
  )
}
