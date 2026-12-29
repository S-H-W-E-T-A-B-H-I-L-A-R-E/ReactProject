const KEY = 'hisaab:v1'
const SLICES = ['users', 'auth', 'groups', 'expenses', 'settlements']

/** Returns saved state, or undefined when there is none or it can't be read. */
export function parseState(text) {
  try {
    const saved = JSON.parse(text)
    const usable = saved && SLICES.every((s) =>
      s === 'auth' ? 'userId' in saved.auth : Array.isArray(saved[s].ids) && saved[s].entities)
    return usable ? Object.fromEntries(SLICES.map((s) => [s, saved[s]])) : undefined
  } catch {
    return undefined
  }
}

export function loadState() {
  try {
    return parseState(localStorage.getItem(KEY))
  } catch {
    return undefined // storage is blocked
  }
}

/** Saves every change, and picks up changes made in other tabs. */
export function connectStorage(store, hydrate) {
  let last = store.getState()
  store.subscribe(() => {
    const state = store.getState()
    if (state === last) return
    last = state
    try {
      const text = JSON.stringify(state)
      if (text !== localStorage.getItem(KEY)) localStorage.setItem(KEY, text)
    } catch (error) {
      console.warn('Changes could not be saved in this browser.', error)
    }
  })
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY || !event.newValue) return
    const incoming = parseState(event.newValue)
    if (incoming) store.dispatch(hydrate(incoming))
  })
}
