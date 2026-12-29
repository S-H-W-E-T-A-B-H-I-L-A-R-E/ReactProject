import { useState } from 'react'
import { Button, ErrorText, Field } from './ui.jsx'

/** Collects a name and optional email. `onAdd` returns an error message or null. */
export default function PersonForm({ onAdd, button = 'Add person' }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!name.trim()) return setError('Enter a name.')
    const problem = onAdd({ name: name.trim(), email: email.trim().toLowerCase() })
    if (problem) return setError(problem)
    setName('')
    setEmail('')
    setError('')
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required maxLength={40} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email (optional)" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <p className="text-base text-muted">If they create an account here with this email, the group will be waiting for them.</p>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="secondary">{button}</Button>
    </form>
  )
}
