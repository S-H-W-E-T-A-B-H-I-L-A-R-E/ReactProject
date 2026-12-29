import { createEntityAdapter, createSlice, nanoid } from '@reduxjs/toolkit'
import { groupDeleted } from './groupsSlice.js'

const adapter = createEntityAdapter({
  sortComparer: (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
})

const expensesSlice = createSlice({
  name: 'expenses',
  initialState: adapter.getInitialState(),
  reducers: {
    expenseSaved: adapter.setOne,
    expenseDeleted: adapter.removeOne,
  },
  extraReducers: (builder) => {
    builder.addCase(groupDeleted, (state, { payload: groupId }) => {
      adapter.removeMany(state, state.ids.filter((id) => state.entities[id].groupId === groupId))
    })
  },
})

export const { expenseSaved, expenseDeleted } = expensesSlice.actions
export default expensesSlice.reducer

export const expenseSelectors = adapter.getSelectors((state) => state.expenses)

export const canEditExpense = (expense, userId) => expense.createdBy === userId

/** Adds an expense, or updates it when `id` is given. Only its creator can update it. */
export const saveExpense = ({ id, ...fields }) => (dispatch, getState) => {
  const { auth, expenses } = getState()
  const existing = id ? expenses.entities[id] : null
  if (id && (!existing || !canEditExpense(existing, auth.userId))) return
  dispatch(expenseSaved({
    id: existing?.id ?? nanoid(),
    createdBy: existing?.createdBy ?? auth.userId,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    ...fields,
  }))
}

export const deleteExpense = (id) => (dispatch, getState) => {
  const { auth, expenses } = getState()
  const expense = expenses.entities[id]
  if (expense && canEditExpense(expense, auth.userId)) dispatch(expenseDeleted(id))
}
