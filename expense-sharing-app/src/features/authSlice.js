import { createAsyncThunk, createSlice, nanoid } from '@reduxjs/toolkit'
import { hashPassword } from '../lib/password.js'
import { findByEmail, normalizeEmail, userSaved } from './usersSlice.js'

export const register = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }, { dispatch, getState, rejectWithValue }) => {
    const taken = () => findByEmail(getState(), email)?.hash
    const message = 'An account with this email already exists. Log in instead.'
    if (taken()) return rejectWithValue(message)
    const credentials = await hashPassword(password)
    if (taken()) return rejectWithValue(message)
    const id = findByEmail(getState(), email)?.id ?? nanoid()
    dispatch(userSaved({ id, name: name.trim(), email: normalizeEmail(email), ...credentials }))
    return id
  },
)

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { getState, rejectWithValue }) => {
    const user = findByEmail(getState(), email)
    const valid = user?.hash && (await hashPassword(password, user.salt)).hash === user.hash
    if (!valid) return rejectWithValue('That email and password don’t match an account in this browser.')
    return user.id
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState: { userId: null },
  reducers: {
    loggedIn: (state, action) => { state.userId = action.payload },
    loggedOut: (state) => { state.userId = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.fulfilled, (state, action) => { state.userId = action.payload })
      .addCase(login.fulfilled, (state, action) => { state.userId = action.payload })
  },
})

export const { loggedIn, loggedOut } = authSlice.actions
export default authSlice.reducer

export const selectCurrentUser = (state) => state.users.entities[state.auth.userId] ?? null
