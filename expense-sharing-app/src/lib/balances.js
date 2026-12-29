/**
 * Net position per member. Positive means the group owes them,
 * negative means they owe the group. The values always sum to zero.
 */
export function netBalances(memberIds, expenses, settlements) {
  const net = Object.fromEntries(memberIds.map((id) => [id, 0]))
  const add = (id, amount) => { net[id] = (net[id] ?? 0) + amount }

  for (const e of expenses) {
    add(e.paidBy, e.amount)
    for (const [id, share] of Object.entries(e.shares)) add(id, -share)
  }
  for (const s of settlements) {
    add(s.from, s.amount)
    add(s.to, -s.amount)
  }
  return net
}

/**
 * Who owes whom, following the actual expenses. Debts between the same two
 * people are netted, and circular debts (A to B to C to A) are cancelled.
 */
export function directDebts(expenses, settlements) {
  const owes = new Map() // from -> Map(to -> amount)
  const get = (from, to) => owes.get(from)?.get(to) ?? 0
  const set = (from, to, amount) => {
    if (!owes.has(from)) owes.set(from, new Map())
    if (amount > 0) owes.get(from).set(to, amount)
    else owes.get(from).delete(to)
  }
  const add = (from, to, amount) => {
    if (from === to || amount === 0) return
    const net = get(from, to) - get(to, from) + amount
    set(from, to, net)
    set(to, from, -net)
  }

  for (const e of expenses) {
    for (const [id, share] of Object.entries(e.shares)) add(id, e.paidBy, share)
  }
  for (const s of settlements) add(s.to, s.from, s.amount)

  let cycle
  while ((cycle = findCycle(owes))) {
    const edges = cycle.map((id, i) => [id, cycle[(i + 1) % cycle.length]])
    const smallest = Math.min(...edges.map(([a, b]) => get(a, b)))
    edges.forEach(([a, b]) => set(a, b, get(a, b) - smallest))
  }

  return [...owes].flatMap(([from, targets]) =>
    [...targets].map(([to, amount]) => ({ from, to, amount })),
  )
}

function findCycle(owes) {
  const done = new Set()
  const path = []
  const visit = (id) => {
    const at = path.indexOf(id)
    if (at !== -1) return path.slice(at)
    if (done.has(id)) return null
    path.push(id)
    for (const next of owes.get(id)?.keys() ?? []) {
      const found = visit(next)
      if (found) return found
    }
    path.pop()
    done.add(id)
    return null
  }
  for (const id of owes.keys()) {
    const found = visit(id)
    if (found) return found
  }
  return null
}

/** Above this many unsettled people the exact search is too slow for a browser. */
const EXACT_LIMIT = 15

/**
 * Fewest payments that settle everyone.
 *
 * A set of k people whose balances sum to zero can be settled in k - 1 payments,
 * so the total is lowest when people are divided into as many zero-sum sets as
 * possible. That division is found with dynamic programming over subsets.
 * Bigger groups use one greedy pass, which needs at most n - 1 payments.
 */
export function simplifyDebts(net) {
  const people = Object.entries(net)
    .filter(([, amount]) => amount !== 0)
    .map(([id, amount]) => ({ id, amount }))
  if (people.length === 0) return []
  const sets = people.length <= EXACT_LIMIT ? zeroSumSets(people) : [people]
  return sets.flatMap(settleGreedily)
}

function zeroSumSets(people) {
  const size = 1 << people.length
  const sum = new Float64Array(size)
  const best = new Int8Array(size) // most zero-sum sets that fit in this subset
  const last = new Int8Array(size) // person removed to reach that best result

  for (let mask = 1; mask < size; mask++) {
    const low = 31 - Math.clz32(mask & -mask)
    sum[mask] = sum[mask & (mask - 1)] + people[low].amount
    best[mask] = -1
    for (let i = 0; i < people.length; i++) {
      if (!(mask & (1 << i))) continue
      const count = best[mask ^ (1 << i)]
      if (count > best[mask]) {
        best[mask] = count
        last[mask] = i
      }
    }
    if (sum[mask] === 0) best[mask] += 1
  }

  // Walk back from everyone. Each time the running sum is zero, a set closes.
  const sets = []
  let mask = size - 1
  let current = []
  while (mask) {
    if (sum[mask] === 0 && current.length) {
      sets.push(current)
      current = []
    }
    current.push(people[last[mask]])
    mask ^= 1 << last[mask]
  }
  sets.push(current)
  return sets
}

function settleGreedily(people) {
  const byAmount = (a, b) => b.amount - a.amount
  const creditors = people.filter((p) => p.amount > 0).map((p) => ({ ...p })).sort(byAmount)
  const debtors = people.filter((p) => p.amount < 0).map((p) => ({ id: p.id, amount: -p.amount })).sort(byAmount)

  const payments = []
  let c = 0
  let d = 0
  while (c < creditors.length && d < debtors.length) {
    const amount = Math.min(creditors[c].amount, debtors[d].amount)
    payments.push({ from: debtors[d].id, to: creditors[c].id, amount })
    creditors[c].amount -= amount
    debtors[d].amount -= amount
    if (creditors[c].amount === 0) c++
    if (debtors[d].amount === 0) d++
  }
  return payments
}
