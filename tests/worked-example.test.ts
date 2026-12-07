/**
 * The worked example of Section 2.3: a 10-square bare board with exact landing, one player.
 * Every number the paper computes by hand is recomputed here in exact fractions, and checked against
 * an independent value iteration over squares (both end rules) and the bounds and approximation of Theorem 8.
 */
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { exactBareBounds, exactBareRecurrence, renewalExactBare } from '../src/theory.ts'
import { close } from './helpers.ts'

const M = 10
const paper = readFileSync(new URL('../paper/paper.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const has = (s: string) => assert.ok(paper.includes(s), `paper should contain "${s}"`)

/** Exact rationals as reduced BigInt pairs. */
type Frac = { p: bigint; q: bigint }
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
const frac = (p: bigint, q = 1n): Frac => {
  const g = gcd(p, q)
  return { p: p / g, q: q / g }
}
const add = (a: Frac, b: Frac) => frac(a.p * b.q + b.p * a.q, a.q * b.q)
const div = (a: Frac, n: bigint) => frac(a.p, a.q * n)
const show = (a: Frac) => (a.q === 1n ? `${a.p}` : `${a.p}/${a.q}`)
const num = (a: Frac) => Number(a.p) / Number(a.q)

/** lambda(d) for d = 0..M by the hand recurrence of Section 2.3: n inside the zone, 1 + mean of the n previous values outside. */
function handTable(n: number): Frac[] {
  const lam: Frac[] = [frac(0n)]
  for (let d = 1; d <= M; d++) {
    if (d <= n) lam.push(frac(BigInt(n)))
    else {
      let s = frac(0n)
      for (let f = 1; f <= n; f++) s = add(s, lam[d - f])
      lam.push(add(frac(1n), div(s, BigInt(n))))
    }
  }
  return lam
}

/** Independent check: value iteration on squares 0..M with the end rule applied face by face (no zone argument). */
function valueIteration(n: number, rule: 'exact' | 'bounce'): number[] {
  let v = new Array(M + 1).fill(0)
  for (let it = 0; it < 20000; it++) {
    const next = v.map((_, s) => {
      if (s === M) return 0
      let sum = 0
      for (let f = 1; f <= n; f++) {
        const to = s + f <= M ? s + f : rule === 'exact' ? s : 2 * M - s - f
        sum += v[to]
      }
      return 1 + sum / n
    })
    const moved = Math.max(...next.map((x, i) => Math.abs(x - v[i])))
    v = next
    if (moved < 1e-14) break
  }
  return v
}

test('Section 2.3: the D2 and D3 tables, in exact fractions, match the paper', () => {
  const d2 = handTable(2).slice(1)
  assert.deepEqual(d2.map(show), ['2', '2', '3', '7/2', '17/4', '39/8', '89/16', '199/32', '441/64', '967/128'])
  has(`| $\\lambda(d)$, D2 | ${d2.map((x) => String(num(x))).join(' | ')} |`)
  has('the D2 needs $967/128 = 7.5546875$ rolls')

  const d3 = handTable(3).slice(1)
  has(`| $\\lambda(d)$, D3 | ${d3.map(show).join(' | ')} |`)
  assert.equal(show(d3[M - 1]), '4987/729')
  has(`$4987/729 \\approx ${num(d3[M - 1]).toFixed(4)}$`)
  has(`= 13/3$`)

  // The worked lines: lambda(3), lambda(4) for the D2 and lambda(4), lambda(5) for the D3.
  has('$\\lambda(3) = 1 + \\tfrac12(2 + 2) = 3$ and $\\lambda(4) = 1 + \\tfrac12(3 + 2) = 3.5$')
  has('$\\lambda(4) = 1 + \\tfrac13(3 + 3 + 3) = 4$ and $\\lambda(5) = 1 + \\tfrac13(4 + 3 + 3) = 13/3$')
})

test('Section 2.3: the hand values agree with an independent value iteration, under exact landing and bounce back', () => {
  for (const n of [2, 3, 4, 5]) {
    const hand = handTable(n)
    for (const rule of ['exact', 'bounce'] as const) {
      const v = valueIteration(n, rule)
      for (let s = 0; s < M; s++) close(v[s], num(hand[M - s]), 1e-11, `D${n} ${rule} square ${s}`)
    }
    close(exactBareRecurrence(n, M), num(hand[M]), 1e-12, `theory.ts D${n}`)
  }
})

test('Section 2.3: Theorems 7 and 8 on the small board, and the best die', () => {
  const d2 = num(handTable(2)[M])
  const d3 = num(handTable(3)[M])
  const d4 = handTable(4)[M]
  assert.equal(show(d4), '6965/1024')
  has('$6965/1024 \\approx 6.8018$ for a D4')
  has(`$${num(handTable(5)[M]).toFixed(4)}$ for a D5`)

  // Theorem 7: walking time = total - n.
  has(`$6.8409 - 3 = ${(d3 - 3).toFixed(4)}$`)
  // Theorem 8(a) bounds for the D3: 6.5 and 7.5.
  const b = exactBareBounds(3, M)
  assert.deepEqual([b.lower, b.upper], [6.5, 7.5])
  assert.ok(b.lower <= d3 && d3 <= b.upper)
  has('between $3 + 2 \\cdot 7/4 = 6.5$ and $3 + 2 \\cdot 9/4 = 7.5$')
  // Theorem 8(b) errors.
  close(renewalExactBare(3, M), 3 + 46 / 12, 1e-15)
  close(renewalExactBare(2, M), 2 + 50 / 9, 1e-15)
  has(`off by $${(d3 - renewalExactBare(3, M)).toFixed(4)}$`)
  has(`off by $${Math.abs(d2 - renewalExactBare(2, M)).toFixed(4)}$`)

  // D4 is the fastest die on this board (D2 to D9; D10 and up are the geometric clock of Corollary 6, mean >= 10).
  const means = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => num(handTable(n)[M]))
  assert.equal(means.indexOf(Math.min(...means)) + 2, 4)
  // ...so the floor rule floor(sqrt(2m) - 1) = 3 fails for one player here.
  assert.equal(Math.floor(Math.sqrt(2 * M) - 1), 3)
  has('$\\lfloor \\sqrt{2m} - 1 \\rfloor = 3$')
})
