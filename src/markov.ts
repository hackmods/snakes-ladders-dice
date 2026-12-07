/**
 * Exact maths. One token on the board is a Markov chain over squares 0..100 with 100 absorbing.
 * Pushing the distribution forward one roll at a time gives P(T > t), the chance a token still
 * hasn't finished after t of its own rolls. Everything else (rounds, seats, win odds) comes from that.
 */
import { step } from './rules.ts'
import { GOAL, type Board, type Rule } from './types.ts'

export interface Row {
  to: Int32Array
  p: Float64Array
}

export interface Chain {
  rows: Row[] // 0..99 (100 is absorbing)
  /** Chance a roll from this square lands on a snake head / ladder foot. */
  snakeP: Float64Array
  ladderP: Float64Array
}

/** Row for one square and one die. */
function rowFor(board: Board, s: number, die: number, rule: Rule, acc: Float64Array) {
  acc.fill(0)
  let snake = 0
  let ladder = 0
  const w = 1 / die
  for (let r = 1; r <= die; r++) {
    const o = step(board, s, r, rule)
    acc[o.final] += w
    if (o.kind === 'snake') snake += w
    else if (o.kind === 'ladder') ladder += w
  }
  let n = 0
  for (let i = 0; i <= GOAL; i++) if (acc[i] > 0) n++
  const to = new Int32Array(n)
  const p = new Float64Array(n)
  let k = 0
  for (let i = 0; i <= GOAL; i++) {
    if (acc[i] > 0) {
      to[k] = i
      p[k] = acc[i]
      k++
    }
  }
  return { row: { to, p }, snake, ladder }
}

/** dieAt(s) lets a strategist use a different die on each square. */
export function buildChain(board: Board, die: number | ((s: number) => number), rule: Rule): Chain {
  const rows: Row[] = []
  const snakeP = new Float64Array(GOAL)
  const ladderP = new Float64Array(GOAL)
  const acc = new Float64Array(GOAL + 1)
  for (let s = 0; s < GOAL; s++) {
    const d = typeof die === 'number' ? die : die(s)
    const r = rowFor(board, s, d, rule, acc)
    rows.push(r.row)
    snakeP[s] = r.snake
    ladderP[s] = r.ladder
  }
  return { rows, snakeP, ladderP }
}

export interface Dist {
  /** surv[t] = P(token has not finished after t of its rolls). surv[0] = 1 unless it starts on 100. */
  surv: Float64Array
  /** Geometric decay of surv past the end of the array. */
  ratio: number
  /** Expected rolls to finish. */
  mean: number
  /** Expected snake bites and ladder climbs before finishing. */
  snakes: number
  ladders: number
}

/**
 * Lemma 1: a token finishes with probability 1 iff every square it can reach from start can still reach 100.
 * Checked on the transition graph (edges with positive probability).
 */
export function canFinish(chain: Chain, start = 0): boolean {
  const seen = new Uint8Array(GOAL + 1)
  const stack = [start]
  seen[start] = 1
  while (stack.length) {
    const s = stack.pop()!
    if (s === GOAL) continue
    for (const t of chain.rows[s].to) if (!seen[t]) {
      seen[t] = 1
      stack.push(t)
    }
  }
  // Squares that can reach 100: reverse search.
  const good = new Uint8Array(GOAL + 1)
  good[GOAL] = 1
  let changed = true
  while (changed) {
    changed = false
    for (let s = 0; s < GOAL; s++) {
      if (good[s]) continue
      for (const t of chain.rows[s].to) if (good[t]) {
        good[s] = 1
        changed = true
        break
      }
    }
  }
  for (let s = 0; s <= GOAL; s++) if (seen[s] && !good[s]) return false
  return true
}

export function finishDist(chain: Chain, start = 0, tol = 1e-10, maxT = 30000): Dist {
  if (start !== GOAL && !canFinish(chain, start)) {
    return { surv: Float64Array.from([1]), ratio: 1, mean: Infinity, snakes: Infinity, ladders: Infinity }
  }
  let v = new Float64Array(GOAL + 1)
  let nv = new Float64Array(GOAL + 1)
  const surv: number[] = [start === GOAL ? 0 : 1]
  if (start === GOAL) return { surv: Float64Array.from(surv), ratio: 0, mean: 0, snakes: 0, ladders: 0 }
  v[start] = 1
  let snakes = 0
  let ladders = 0
  let alive = 1
  let t = 0
  let prevRatio = -1
  let stable = 0
  while (alive > tol && t < maxT) {
    nv.fill(0)
    for (let s = 0; s < GOAL; s++) {
      const m = v[s]
      if (m === 0) continue
      snakes += m * chain.snakeP[s]
      ladders += m * chain.ladderP[s]
      const row = chain.rows[s]
      const to = row.to
      const p = row.p
      for (let k = 0; k < to.length; k++) nv[to[k]] += m * p[k]
    }
    nv[GOAL] = 0
    let sum = 0
    for (let s = 0; s < GOAL; s++) sum += nv[s]
    alive = sum
    // Once the curve has settled into its geometric tail, the rest is summed exactly by the ratio.
    const ratio = alive / surv[surv.length - 1]
    surv.push(alive)
    if (alive < 1e-4 && Math.abs(ratio - prevRatio) < 1e-12) stable++
    else stable = 0
    prevRatio = ratio
    if (stable >= 12) {
      t++
      break
    }
    const tmp = v
    v = nv
    nv = tmp
    t++
  }
  const n = surv.length
  const ratio = n >= 2 && surv[n - 2] > 0 ? Math.min(surv[n - 1] / surv[n - 2], 0.999999) : 0
  let mean = 0
  for (let i = 0; i < n; i++) mean += surv[i]
  const last = surv[n - 1]
  if (last > 0 && ratio > 0) {
    const extra = (last * ratio) / (1 - ratio)
    mean += extra
    // Bites keep coming in the tail at the same per-roll rate.
    const perRoll = mean > 0 ? snakes / (mean - extra) : 0
    snakes += perRoll * extra
    const perRollL = mean > 0 ? ladders / (mean - extra) : 0
    ladders += perRollL * extra
  }
  return { surv: Float64Array.from(surv), ratio, mean, snakes, ladders }
}

/** P(T > t) with the geometric tail. */
export function survAt(d: Dist, t: number): number {
  const n = d.surv.length
  if (t < n) return d.surv[t]
  return d.surv[n - 1] * Math.pow(d.ratio, t - n + 1)
}
