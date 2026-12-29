import { useCallback } from 'react'
import { useSelector } from 'react-redux'

/** Returns nameOf(id, midSentence), which gives "You" or "you" for the current user. */
export function useNameOf() {
  const me = useSelector((s) => s.auth.userId)
  const users = useSelector((s) => s.users.entities)
  return useCallback(
    (id, midSentence = false) => (id === me ? (midSentence ? 'you' : 'You') : users[id]?.name ?? 'Someone'),
    [me, users],
  )
}
