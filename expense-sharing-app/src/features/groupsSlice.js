import { createEntityAdapter, createSlice, nanoid } from '@reduxjs/toolkit'
import { findByEmail, normalizeEmail, userSaved } from './usersSlice.js'

const adapter = createEntityAdapter({ sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) })

const groupsSlice = createSlice({
  name: 'groups',
  initialState: adapter.getInitialState(),
  reducers: {
    groupAdded: adapter.addOne,
    groupDeleted: adapter.removeOne, // expenses and settlements listen for this too
    memberAdded(state, { payload: { groupId, userId } }) {
      const group = state.entities[groupId]
      if (group && !group.memberIds.includes(userId)) group.memberIds.push(userId)
    },
    memberRemoved(state, { payload: { groupId, userId } }) {
      const group = state.entities[groupId]
      if (group) group.memberIds = group.memberIds.filter((id) => id !== userId)
    },
  },
})

export const { groupAdded, groupDeleted, memberAdded, memberRemoved } = groupsSlice.actions
export default groupsSlice.reducer

export const groupSelectors = adapter.getSelectors((state) => state.groups)

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O or 1/I
const makeCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => CODE_LETTERS[n % 32]).join('')

/** Finds the person by email, or creates an unregistered member. Returns their id. */
const ensureUser = ({ name, email }) => (dispatch, getState) => {
  const existing = email && findByEmail(getState(), email)
  if (existing) return existing.id
  const user = { id: nanoid(), name: name.trim(), email: email ? normalizeEmail(email) : null }
  dispatch(userSaved(user))
  return user.id
}

export const createGroup = ({ name, currency, members }) => (dispatch, getState) => {
  const me = getState().auth.userId
  const memberIds = [...new Set([me, ...members.map((m) => dispatch(ensureUser(m)))])]
  const group = {
    id: nanoid(), name: name.trim(), currency, memberIds,
    code: makeCode(), createdBy: me, createdAt: new Date().toISOString(),
  }
  dispatch(groupAdded(group))
  return group.id
}

/** Returns an error message, or null when the member was added. */
export const addMember = (groupId, person) => (dispatch, getState) => {
  const existing = person.email && findByEmail(getState(), person.email)
  if (existing && getState().groups.entities[groupId].memberIds.includes(existing.id)) {
    return `${existing.name} is already in this group.`
  }
  dispatch(memberAdded({ groupId, userId: dispatch(ensureUser(person)) }))
  return null
}

export const joinGroup = (code) => (dispatch, getState) => {
  const group = groupSelectors.selectAll(getState()).find((g) => g.code === code.trim().toUpperCase())
  if (!group) return { error: 'No group in this browser has that code. Check it and try again.' }
  dispatch(memberAdded({ groupId: group.id, userId: getState().auth.userId }))
  return { groupId: group.id }
}
