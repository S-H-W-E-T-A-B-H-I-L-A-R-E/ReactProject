import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'

const BUTTON = 'inline-flex min-h-11 items-center justify-center rounded-md pt-0.5 font-semibold transition-colors disabled:opacity-50'
const VARIANTS = {
  primary: 'px-4 bg-ink text-white hover:bg-ink-deep',
  accent: 'px-4 bg-turmeric text-ink-deep hover:bg-[#ffcb3d]',
  secondary: 'px-4 border border-ink/30 bg-white text-ink hover:border-ink',
  danger: 'px-4 bg-owes text-white hover:bg-[#94252e]',
  quiet: 'px-2 text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink',
}

export function Button({ variant = 'primary', className = '', to, ...props }) {
  const classes = `${BUTTON} ${VARIANTS[variant]} ${className}`
  return to ? <Link to={to} className={classes} {...props} /> : <button type="button" className={classes} {...props} />
}

export const inputClass =
  'min-h-11 w-full rounded-md border border-[#8b8eab] bg-white px-3 pt-0.5 text-text placeholder:text-[#74769a] aria-invalid:border-owes'

export function Field({ label, hint, error, as: As = 'input', children, ...props }) {
  const id = useId()
  const note = error || hint
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">{label}</label>
      <As
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      >
        {children}
      </As>
      {note && <p id={`${id}-note`} className={`mt-1 text-base ${error ? 'text-owes' : 'text-muted'}`}>{note}</p>}
    </div>
  )
}

export function ErrorText({ children }) {
  return children ? <p role="alert" className="font-medium text-owes">{children}</p> : null
}

/** Rendered only while open, so its content starts fresh each time. */
export function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg bg-white text-text"
    >
      <div className="p-6">
        <h2 id={titleId} className="display mb-4 text-2xl">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

export function ConfirmModal({ title, body, action, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p>{body}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm}>{action}</Button>
      </div>
    </Modal>
  )
}
