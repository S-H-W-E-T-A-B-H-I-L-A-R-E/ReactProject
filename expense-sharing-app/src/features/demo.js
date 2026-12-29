import { localDate } from '../lib/dates.js'
import { hashPassword } from '../lib/password.js'
import { allocate } from '../lib/splits.js'
import { loggedIn } from './authSlice.js'
import { expenseSaved } from './expensesSlice.js'
import { groupAdded } from './groupsSlice.js'
import { userSaved } from './usersSlice.js'

const ME = 'demo-asha'

/** Loads a sample account the first time, then just logs in to it. */
export const startDemo = () => async (dispatch, getState) => {
  if (!getState().users.entities[ME]) {
    const credentials = await hashPassword('demo1234')
    dispatch(userSaved({ id: ME, name: 'Asha', email: 'asha@example.com', ...credentials }))
    const people = [['demo-rohan', 'Rohan'], ['demo-meera', 'Meera'], ['demo-kabir', 'Kabir'], ['demo-zoya', 'Zoya']]
    people.forEach(([id, name]) =>
      dispatch(userSaved({ id, name, email: `${name.toLowerCase()}@example.com` })))

    const day = (ago) => {
      const d = new Date()
      d.setDate(d.getDate() - ago)
      return d
    }
    const addGroup = (id, name, code, memberIds, ago) =>
      dispatch(groupAdded({ id, name, code, memberIds, currency: 'INR', createdBy: ME, createdAt: day(ago).toISOString() }))
    const add = (id, groupId, description, rupees, paidBy, among, ago, createdBy = ME) => {
      const amount = rupees * 100
      const parts = allocate(amount, among.map(() => 1))
      dispatch(expenseSaved({
        id, groupId, description, amount, paidBy, createdBy,
        splitType: 'equal', inputs: {},
        shares: Object.fromEntries(among.map((m, i) => [m, parts[i]])),
        date: localDate(day(ago)), createdAt: day(ago).toISOString(),
      }))
    }

    const goa = [ME, 'demo-rohan', 'demo-meera', 'demo-kabir']
    addGroup('demo-goa', 'Goa weekend', 'GOA234', goa, 9)
    add('demo-e1', 'demo-goa', 'Beach house, 2 nights', 14400, ME, goa, 8)
    add('demo-e2', 'demo-goa', 'Scooter rental', 2400, 'demo-rohan', goa, 7, 'demo-rohan')
    add('demo-e3', 'demo-goa', 'Dinner at the shack', 3850, 'demo-meera', goa, 7)
    add('demo-e4', 'demo-goa', 'Dolphin boat ride', 1800, ME, [ME, 'demo-meera', 'demo-kabir'], 6)

    const flat = [ME, 'demo-zoya', 'demo-kabir']
    addGroup('demo-flat', 'Flat 402', 'FLT402', flat, 40)
    add('demo-e5', 'demo-flat', 'Electricity bill', 2760, 'demo-zoya', flat, 12)
    add('demo-e6', 'demo-flat', 'Broadband', 999, ME, flat, 10)
  }
  dispatch(loggedIn(ME))
}
