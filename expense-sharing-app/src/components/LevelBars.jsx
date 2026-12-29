import { formatMoney } from '../lib/money.js'

/**
 * One bar per person around a shared zero line: right means they get money
 * back, left means they owe. The bars shrink to the line as debts are settled.
 */
export default function LevelBars({ rows, currency, scale }) {
  const max = scale ?? Math.max(1, ...rows.map((r) => Math.abs(r.amount)))
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ id, name, amount }) => {
        const width = `${(Math.abs(amount) / max) * 50}%`
        const tone = amount > 0 ? 'text-gets' : amount < 0 ? 'text-owes' : 'text-muted'
        return (
          <li key={id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-semibold">{name}</span>
              <span className={`shrink-0 font-medium tabular-nums ${tone}`}>
                {amount > 0 && `${name === 'You' ? 'get' : 'gets'} back ${formatMoney(amount, currency)}`}
                {amount < 0 && `${name === 'You' ? 'owe' : 'owes'} ${formatMoney(-amount, currency)}`}
                {amount === 0 && 'settled'}
              </span>
            </div>
            <div aria-hidden="true" className="relative mt-1.5 h-3 bg-ground">
              <span
                className={`absolute inset-y-0 transition-[width] duration-500 ease-out ${amount < 0 ? 'right-1/2 bg-owes' : 'left-1/2 bg-gets'}`}
                style={{ width }}
              />
              <span className="absolute -inset-y-0.5 left-1/2 w-0.5 -translate-x-1/2 bg-text" />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
