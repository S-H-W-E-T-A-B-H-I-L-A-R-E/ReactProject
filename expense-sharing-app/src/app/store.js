import { combineReducers, configureStore, createAction } from '@reduxjs/toolkit'
import auth from '../features/authSlice.js'
import expenses from '../features/expensesSlice.js'
import groups from '../features/groupsSlice.js'
import settlements from '../features/settlementsSlice.js'
import users from '../features/usersSlice.js'

const appReducer = combineReducers({ users, auth, groups, expenses, settlements })

export const hydrated = createAction('app/hydrated')

export const createStore = (preloadedState) =>
  configureStore({
    reducer: (state, action) => appReducer(hydrated.match(action) ? action.payload : state, action),
    preloadedState,
  })
