import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import LevelBars from '../components/LevelBars.jsx'
import { Wordmark } from '../components/Layout.jsx'
import { Button, ErrorText, Field } from '../components/ui.jsx'
import { login, register } from '../features/authSlice.js'
import { startDemo } from '../features/demo.js'
import { netBalances, simplifyDebts } from '../lib/balances.js'
import { formatMoney } from '../lib/money.js'

const COPY = {
  login: { title: 'Log in', button: 'Log in', busy: 'Logging in…', other: '/register', prompt: 'New here?', link: 'Create an account' },
  register: { title: 'Create an account', button: 'Create account', busy: 'Creating account…', other: '/login', prompt: 'Already have an account?', link: 'Log in' },
}

export default function AuthPage({ mode }) {
  const copy = COPY[mode]
  const dispatch = useDispatch()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  })

  const run = async (action) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (problem) {
      setError(typeof problem === 'string' ? problem : problem.message)
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (mode === 'register' && !form.name.trim()) return setError('Enter your name.')
    run(() => dispatch(mode === 'register' ? register(form) : login(form)).unwrap())
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <section className="order-2 flex flex-col justify-between gap-10 bg-ink px-6 py-10 text-white sm:px-12 lg:order-1 lg:py-12">
        <div className="hidden lg:block"><Wordmark /></div>
        <div className="mx-auto w-full max-w-lg lg:mx-0">
          <p className="display text-4xl sm:text-5xl">Split the trip. Settle it in a few payments.</p>
          <TryIt />
        </div>
        <p className="max-w-lg text-white/80">
          Everything stays in this browser. Nothing is sent to a server, so use a password you don’t use anywhere else.
        </p>
      </section>

      <main className="order-1 lg:order-2">
        <div className="bg-ink px-6 py-4 text-white lg:hidden"><Wordmark /></div>
        <div className="mx-auto flex max-w-md flex-col justify-center px-6 py-10 lg:min-h-dvh">
          <h1 className="display text-3xl">{copy.title}</h1>
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'register' && <Field label="Name" autoComplete="name" required maxLength={40} {...bind('name')} />}
            <Field label="Email" type="email" autoComplete="email" required {...bind('email')} />
            <Field
              label="Password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : undefined}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              hint={mode === 'register' ? 'At least 8 characters.' : undefined}
              {...bind('password')}
            />
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy} className="w-full">{busy ? copy.busy : copy.button}</Button>
          </form>
          <p className="mt-4">
            {copy.prompt}{' '}
            <Link to={copy.other} state={location.state} className="font-semibold text-ink underline underline-offset-4">{copy.link}</Link>
          </p>
          <div className="mt-8 border-t border-line pt-6">
            <p className="mb-3 text-muted">Want to look around first?</p>
            <Button variant="secondary" disabled={busy} onClick={() => run(() => dispatch(startDemo()))} className="w-full">
              Open the sample account
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}

const PEOPLE = { asha: 'Asha', rohan: 'Rohan', meera: 'Meera', kabir: 'Kabir' }
const START = { asha: 840000, rohan: -276000, meera: -121000, kabir: -443000 }

/** A small working example of settling a group, using the app's own logic. */
function TryIt() {
  const [paid, setPaid] = useState([])
  const net = { ...START }
  for (const [id, amount] of Object.entries(netBalances(Object.keys(START), [], paid))) net[id] += amount
  const next = simplifyDebts(net)[0]
  return (
    <div className="mt-8 rounded-lg bg-white p-5 text-text">
      <LevelBars rows={Object.keys(PEOPLE).map((id) => ({ id, name: PEOPLE[id], amount: net[id] }))} currency="INR" scale={840000} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite">
          {next ? `${PEOPLE[next.from]} pays ${PEOPLE[next.to]} ${formatMoney(next.amount)}` : 'All settled in three payments.'}
        </p>
        <Button variant="accent" onClick={() => setPaid(next ? [...paid, next] : [])}>
          {next ? 'Mark as paid' : 'Start again'}
        </Button>
      </div>
    </div>
  )
}
