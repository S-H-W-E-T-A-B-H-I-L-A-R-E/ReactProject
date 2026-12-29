import { describe, expect, it } from 'vitest'
import { directDebts, netBalances, simplifyDebts } from '../src/lib/balances.js'
import { parseAmount } from '../src/lib/money.js'
import { allocate, computeShares } from '../src/lib/splits.js'

const total = (values) => Object.values(values).reduce((a, b) => a + b, 0)
const applyPayments = (net, payments) => {
  const left = { ...net }
  payments.forEach(({ from, to, amount }) => { left[from] += amount; left[to] -= amount })
  return Object.values(left)
}

describe('parseAmount', () => {
  it('reads amounts as minor units', () => {
    expect(parseAmount('1,250.5')).toBe(125050)
    expect(parseAmount('0.29')).toBe(29)
    expect(parseAmount('.5')).toBe(50)
  })
  it('rejects anything else', () => {
    for (const bad of ['', '.', '-5', '1.234', 'abc', '1e5']) expect(parseAmount(bad)).toBeNull()
  })
})

describe('splits', () => {
  it('never loses a unit to rounding', () => {
    expect(allocate(10000, [1, 1, 1])).toEqual([3334, 3333, 3333])
    expect(total(allocate(99999, [3333, 3333, 3334]))).toBe(99999)
  })
  it('splits by percentage', () => {
    const { shares } = computeShares({ type: 'percent', amount: 20000, participants: ['a', 'b'], inputs: { a: '62.5', b: '37.5' } })
    expect(shares).toEqual({ a: 12500, b: 7500 })
  })
  it('reports what is left when the parts do not add up', () => {
    const exact = computeShares({ type: 'exact', amount: 10000, participants: ['a', 'b'], inputs: { a: '60', b: '30' } })
    expect(exact).toMatchObject({ shares: null, remaining: 1000 })
    const percent = computeShares({ type: 'percent', amount: 10000, participants: ['a', 'b'], inputs: { a: '60', b: '50' } })
    expect(percent).toMatchObject({ shares: null, remaining: -1000 })
  })
})

describe('balances', () => {
  const expenses = [
    { paidBy: 'a', amount: 900, shares: { a: 300, b: 300, c: 300 } },
    { paidBy: 'b', amount: 300, shares: { c: 300 } },
  ]
  it('nets expenses and settlements to zero overall', () => {
    const net = netBalances(['a', 'b', 'c'], expenses, [{ from: 'c', to: 'a', amount: 100 }])
    expect(net).toEqual({ a: 500, b: 0, c: -500 })
  })
  it('shows direct debts, then fewer once simplified', () => {
    expect(directDebts(expenses, [])).toHaveLength(3)
    expect(simplifyDebts(netBalances(['a', 'b', 'c'], expenses, []))).toEqual([{ from: 'c', to: 'a', amount: 600 }])
  })
  it('leaves no direct debts after the simplified payments are made', () => {
    const payments = simplifyDebts(netBalances(['a', 'b', 'c'], expenses, []))
    expect(directDebts(expenses, payments)).toEqual([])
  })
})

describe('simplifyDebts', () => {
  it('finds the minimum where matching largest amounts would not', () => {
    // Greedy needs 5 payments here. {a, d, e} and {b, c, f} settle in 4.
    const net = { a: 9, b: 8, c: -4, d: -6, e: -3, f: -4 }
    const payments = simplifyDebts(net)
    expect(payments).toHaveLength(4)
    expect(applyPayments(net, payments).every((v) => v === 0)).toBe(true)
  })
  it('settles random groups completely, small and large', () => {
    for (const size of [2, 5, 9, 15, 40]) {
      const net = Object.fromEntries(Array.from({ length: size }, (_, i) => [`p${i}`, Math.floor(Math.random() * 2001) - 1000]))
      net.p0 -= total(net)
      const payments = simplifyDebts(net)
      expect(payments.length).toBeLessThan(size)
      expect(payments.every((p) => p.amount > 0)).toBe(true)
      expect(applyPayments(net, payments).every((v) => v === 0)).toBe(true)
    }
  })
})
