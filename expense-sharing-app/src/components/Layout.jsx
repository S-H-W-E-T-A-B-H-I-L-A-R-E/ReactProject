import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet } from 'react-router-dom'
import { loggedOut, selectCurrentUser } from '../features/authSlice.js'

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 20 24" className="h-7 w-6" aria-hidden="true">
        <path d="M10 0v24" stroke="#fff" strokeWidth="2" />
        <path d="M10 4h10v6H10z" fill="#f5b916" />
        <path d="M0 14h10v6H0z" fill="#fff" />
      </svg>
      <span className="display text-2xl">Hisaab</span>
    </span>
  )
}

export default function Layout() {
  const user = useSelector(selectCurrentUser)
  const dispatch = useDispatch()
  return (
    <>
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/groups" aria-label="Hisaab, your groups"><Wordmark /></Link>
          <div className="flex min-w-0 items-center gap-4">
            <span className="truncate">{user.name}</span>
            <button
              type="button"
              onClick={() => dispatch(loggedOut())}
              className="min-h-11 shrink-0 font-semibold underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </>
  )
}
