import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'

// A user without `hash` is a member someone added who has not registered yet.
// Registering with the same email takes over that record, balances included.
const adapter = createEntityAdapter()

const usersSlice = createSlice({
  name: 'users',
  initialState: adapter.getInitialState(),
  reducers: {
    userSaved: adapter.upsertOne,
  },
})

export const { userSaved } = usersSlice.actions
export default usersSlice.reducer

export const normalizeEmail = (email) => email.trim().toLowerCase()
export const findByEmail = (state, email) =>
  Object.values(state.users.entities).find((u) => u.email && u.email === normalizeEmail(email))
