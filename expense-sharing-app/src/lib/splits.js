import { parseAmount } from './money.js'

export const SPLIT_TYPES = {
  equal: 'Equally',
  exact: 'By amount',
  percent: 'By percentage',
}

/**
 * Divides a whole number in proportion to the weights. The parts always add up
 * to the total: leftover units go to the parts that lost most to rounding.
 */
export function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0)
  if (sum <= 0) return weights.map(() => 0)
  const raw = weights.map((w) => (total * w) / sum)
  const parts = raw.map(Math.floor)
  const left = total - parts.reduce((a, b) => a + b, 0)
  raw
    .map((value, i) => ({ i, lost: value - parts[i] }))
    .sort((a, b) => b.lost - a.lost || a.i - b.i)
    .slice(0, left)
    .forEach(({ i }) => { parts[i] += 1 })
  return parts
}

/**
 * Works out each participant's share.
 * `inputs` maps member id to the text typed for them (exact and percent only).
 * Returns { shares, error, remaining }. `shares` is null while there is an error.
 * `remaining` is what is left to assign, in minor units or hundredths of a percent.
 */
export function computeShares({ type, amount, participants, inputs = {} }) {
  const fail = (error, remaining = null) => ({ shares: null, error, remaining })
  if (participants.length === 0) return fail('Choose at least one person to split with.')
  if (!amount) return fail('Enter an amount greater than zero.')

  const toShares = (values) =>
    Object.fromEntries(participants.map((id, i) => [id, values[i]]))

  if (type === 'equal') {
    return { shares: toShares(allocate(amount, participants.map(() => 1))), error: null, remaining: 0 }
  }

  // Percentages use the same two-decimal parsing, so 33.33% becomes 3333.
  const values = participants.map((id) => (inputs[id]?.trim() ? parseAmount(inputs[id]) : 0))
  if (values.includes(null)) return fail('Use numbers with up to two decimal places.')

  const target = type === 'percent' ? 10000 : amount
  const remaining = target - values.reduce((a, b) => a + b, 0)
  if (remaining !== 0) {
    return fail(
      type === 'percent' ? 'Percentages must add up to 100%.' : 'Amounts must add up to the total.',
      remaining,
    )
  }
  return {
    shares: toShares(type === 'percent' ? allocate(amount, values) : values),
    error: null,
    remaining: 0,
  }
}
