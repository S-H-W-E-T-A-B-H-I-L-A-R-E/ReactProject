import { createEntityAdapter, createSlice, nanoid } from '@reduxjs/toolkit'
import { groupDeleted } from './groupsSlice.js'

const adapter = createEntityAdapter({ sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) })

const settlementsSlice = createSlice({
  name: 'settlements',
  initialState: adapter.getInitialState(),
  reducers: {
    settlementAdded: adapter.addOne,
    settlementDeleted: adapter.removeOne,
  },
  extraReducers: (builder) => {
    builder.addCase(groupDeleted, (state, { payload: groupId }) => {
      adapter.removeMany(state, state.ids.filter((id) => state.entities[id].groupId === groupId))
    })
  },
})

export const { settlementAdded, settlementDeleted } = settlementsSlice.actions
export default settlementsSlice.reducer

export const settlementSelectors = adapter.getSelectors((state) => state.settlements)

export const recordSettlement = ({ groupId, from, to, amount }) => (dispatch, getState) => {
  dispatch(settlementAdded({
    id: nanoid(), groupId, from, to, amount,
    createdBy: getState().auth.userId, createdAt: new Date().toISOString(),
  }))
}
