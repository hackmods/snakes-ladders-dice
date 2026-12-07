/**
 * The strategist: if you could pick any die before every roll, which one gets you home in the
 * fewest rolls? Policy iteration on the single-token chain (exact solve each round).
 */
import { buildChain, type Chain } from './markov.ts'
import { GOAL, type Board, type Rule } from './types.ts'

export interface Policy {
  dice: number[]
  /** Best die per square 0..99 (smallest die among ties). */
  best: Int32Array
  /** 1 when every die in the set is equally good from that square. */
  anyDie: Uint8Array
  /** Expected rolls to finish from each square under the best policy (index 100 = 0). */
  value: Float64Array
  /** Expected rolls from the start for each fixed die. */
  fixed: { die: number; mean: number }[]
  /** Expected rolls from each square for each fixed die: fixedValue[i][s]. */
  fixedValue: Float64Array[]
}

/** Solve (I - P) V = 1 over squares 0..99 for a policy given as chains per square. */
function evaluate(rowsAt: (s: number) => Chain['rows'][number]): Float64Array {
  const n = GOAL
  const A = Array.from({ length: n }, () => new Float64Array(n + 1))
  for (let s = 0; s < n; s++) {
    const row = rowsAt(s)
    A[s][s] += 1
    for (let k = 0; k < row.to.length; k++) {
      const t = row.to[k]
      if (t < GOAL) A[s][t] -= row.p[k]
    }
    A[s][n] = 1
  }
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    if (piv !== c) {
      const tmp = A[c]
      A[c] = A[piv]
      A[piv] = tmp
    }
    const d = A[c][c]
    if (Math.abs(d) < 1e-300) continue
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = A[r][c] / d
      if (f === 0) continue
      const Ar = A[r]
      const Ac = A[c]
      for (let k = c; k <= n; k++) Ar[k] -= f * Ac[k]
    }
  }
  const V = new Float64Array(GOAL + 1)
  for (let s = 0; s < n; s++) V[s] = A[s][n] / A[s][s]
  return V
}

export function solvePolicy(board: Board, rule: Rule, dice: number[]): Policy {
  const chains = dice.map((d) => buildChain(board, d, rule))
  const fixedValue = chains.map((c) => evaluate((s) => c.rows[s]))
  const fixed = dice.map((die, i) => ({ die, mean: fixedValue[i][0] }))

  // Start from the best fixed die, then improve.
  let bestFixed = 0
  for (let i = 1; i < dice.length; i++) if (fixed[i].mean < fixed[bestFixed].mean) bestFixed = i
  const pol = new Int32Array(GOAL).fill(bestFixed)
  let V = fixedValue[bestFixed]
  const q = (i: number, s: number) => {
    const row = chains[i].rows[s]
    let x = 1
    for (let k = 0; k < row.to.length; k++) x += row.p[k] * V[row.to[k]]
    return x
  }
  for (let iter = 0; iter < 60; iter++) {
    let changed = false
    for (let s = 0; s < GOAL; s++) {
      const cur = q(pol[s], s)
      let bi = pol[s]
      let bv = cur
      for (let i = 0; i < dice.length; i++) {
        const x = q(i, s)
        if (x < bv - 1e-9 * Math.max(1, bv)) {
          bv = x
          bi = i
        }
      }
      if (bi !== pol[s]) {
        pol[s] = bi
        changed = true
      }
    }
    if (!changed) break
    V = evaluate((s) => chains[pol[s]].rows[s])
  }

  const best = new Int32Array(GOAL)
  const anyDie = new Uint8Array(GOAL)
  for (let s = 0; s < GOAL; s++) {
    let min = Infinity
    const qs = dice.map((_, i) => q(i, s))
    for (const x of qs) min = Math.min(min, x)
    const tol = 1e-9 * Math.max(1, min)
    let pick = -1
    let ties = 0
    for (let i = 0; i < dice.length; i++) {
      if (qs[i] <= min + tol) {
        ties++
        if (pick < 0) pick = i
      }
    }
    best[s] = dice[pick]
    anyDie[s] = ties === dice.length ? 1 : 0
  }
  return { dice, best, anyDie, value: V, fixed, fixedValue }
}
