/** Every theorem in paper/paper.md, checked numerically against the exact chain. */
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { GAUNTLET } from '../src/analysis.ts'
import { PRESETS, randomBoard } from '../src/boards.ts'
import { buildChain, canFinish, finishDist, survAt } from '../src/markov.ts'
import { race } from '../src/multi.ts'
import { solvePolicy } from '../src/policy.ts'
import { step } from '../src/rules.ts'
import { exactBareBounds, exactBareRecurrence, renewalExactBare, geometricRounds, harmonic, passBareMean, strategistExactBare } from '../src/theory.ts'
import { ALL_DICE, RULES, type Board, type Rule } from '../src/types.ts'
import { bare, close, withJumps } from './helpers.ts'

const dist = (b: Board, die: number, rule: Rule) => finishDist(buildChain(b, die, rule))
const someBoards = [...PRESETS, ...[3, 11, 42, 97].map((s) => randomBoard(s))]

test('Lemma 1: a token finishes almost surely iff every reachable square can still reach 100', () => {
  // Snakes on 97, 98 and 99 back to 90: a D2 can never get past 96.
  const trap = withJumps('trap', { 97: 90, 98: 90, 99: 90 })
  for (const die of [2, 3]) {
    assert.equal(canFinish(buildChain(trap, die, 'exact')), false, `D${die}`)
    assert.equal(dist(trap, die, 'exact').mean, Infinity)
    assert.equal(race([dist(trap, die, 'exact'), dist(trap, die, 'exact')]).meanRounds, Infinity)
  }
  // A D4 can jump from 96 straight onto 100.
  assert.equal(canFinish(buildChain(trap, 4, 'exact')), true)
  assert.ok(Number.isFinite(dist(trap, 4, 'exact').mean))
  // Pass-to-win can trap too: with snakes on both 98 and 99 a D2 can never stand within reach of 100.
  const top = withJumps('top', { 98: 40, 99: 50 })
  assert.equal(canFinish(buildChain(top, 2, 'overshoot')), false)
  assert.equal(canFinish(buildChain(top, 3, 'overshoot')), true)
  // On random boards, canFinish agrees with a finite mean.
  for (let seed = 1; seed <= 60; seed++) {
    const c = buildChain(randomBoard(seed), 2, 'exact')
    assert.equal(canFinish(c), Number.isFinite(finishDist(c).mean), `seed ${seed}`)
  }
})

test('Theorem 1: the race formula matches a direct joint chain for two players', () => {
  // Independent check: push the joint distribution of both tokens forward roll by roll.
  for (const [b, die, rule] of [
    [PRESETS[0], 10, 'exact'],
    [PRESETS[1], 6, 'bounce'],
    [PRESETS[2], 8, 'overshoot'],
  ] as const) {
    const S = 100
    let cur = new Float64Array(S * S)
    cur[0] = 1
    let rounds = 0
    const win = [0, 0]
    for (let t = 0; t < 20000; t++) {
      const mover = t % 2
      let alive = 0
      for (let i = 0; i < cur.length; i++) alive += cur[i]
      if (alive < 1e-13) break
      if (mover === 0) rounds += alive
      const nxt = new Float64Array(S * S)
      for (let i = 0; i < cur.length; i++) {
        const p = cur[i]
        if (p === 0) continue
        const a = Math.floor(i / S)
        const c = i % S
        const pos = mover === 0 ? a : c
        for (let r = 1; r <= die; r++) {
          const f = step(b, pos, r, rule).final
          const q = p / die
          if (f === 100) win[mover] += q
          else nxt[mover === 0 ? f * S + c : a * S + f] += q
        }
      }
      cur = nxt
    }
    const d = dist(b, die, rule)
    const rs = race([d, d])
    close(rs.meanRounds, rounds, 1e-8, `${b.id} D${die} ${rule} rounds`)
    close(rs.seatWin[0], win[0], 1e-8, `${b.id} D${die} ${rule} seat 1`)
  }
})

test('Theorem 2: with identical dice, earlier seats win at least as often', () => {
  for (const b of someBoards) for (const rule of RULES) for (const die of [2, 3, 6, 13, 40, 100]) {
    const d = dist(b, die, rule)
    if (!Number.isFinite(d.mean)) continue
    for (const n of [2, 3, 4]) {
      const w = race(new Array(n).fill(d)).seatWin
      close(w.reduce((a, x) => a + x, 0), 1, 1e-9)
      for (let i = 1; i < n; i++) assert.ok(w[i] <= w[i - 1] + 1e-12, `${b.id} ${rule} D${die} ${n}p seat ${i + 1}`)
    }
  }
})

test('Theorem 3: pass-to-win on a bare board, E[T] = (1 + 1/n)^99 for n >= 99, and the recurrence for every n', () => {
  for (const n of [99, 100]) close(dist(bare(), n, 'overshoot').mean, passBareMean(n), 1e-10, `D${n}`)
  close(passBareMean(100), Math.pow(1.01, 99))
  assert.throws(() => passBareMean(50))
  // e(d): expected rolls to cover distance d with steps uniform on 1..n, overshoot allowed.
  for (const n of ALL_DICE) {
    const e = new Float64Array(101)
    for (let d = 1; d <= 100; d++) {
      let s = 0
      for (let i = Math.max(0, d - n); i < d; i++) s += e[i]
      e[d] = 1 + s / n
    }
    close(dist(bare(), n, 'overshoot').mean, e[100], 1e-9, `D${n}`)
  }
  // With n = m - 1 the value (1 + 1/n)^n climbs to e as the board grows.
  assert.ok(Math.abs(passBareMean(1e6, 1e6 + 1) - Math.E) < 1e-5)
  for (let m = 3; m < 200; m++) assert.ok(passBareMean(m - 1, m) < passBareMean(m, m + 1))
})

test('Theorem 4: pass-to-win on a bare board is monotone: bigger dice never slow any race', () => {
  const means = ALL_DICE.map((n) => dist(bare(), n, 'overshoot'))
  for (const N of [1, 2, 3, 4, 6]) {
    const r = means.map((d) => race(new Array(N).fill(d)).meanRounds)
    for (let i = 1; i < r.length; i++) assert.ok(r[i] <= r[i - 1] + 1e-9, `${N} players D${ALL_DICE[i]}`)
  }
  // Stochastic dominance, the content of the coupling: P(T_{n+1} > t) <= P(T_n > t) for every t.
  for (let i = 1; i < means.length; i++) for (let t = 0; t < 120; t++) assert.ok(survAt(means[i], t) <= survAt(means[i - 1], t) + 1e-12)
})

test('Proposition 5: with snakes and ladders, pass-to-win is not monotone (one ladder; the Gauntlet)', () => {
  // (a) A single ladder 2 -> 99 and no snakes: a D2 beats a D3.
  const one = withJumps('one-ladder', { 2: 99 })
  const e2 = dist(one, 2, 'overshoot').mean
  const e3 = dist(one, 3, 'overshoot').mean
  assert.ok(e3 > e2 + 10, `D2 ${e2}, D3 ${e3}`)
  close(e2, 665 / 36, 1e-9)
  // Yet the D100 is still fastest on that board.
  assert.ok(dist(one, 100, 'overshoot').mean < e2)
  // (b) The Gauntlet: the D2 beats every bigger die, including the D100.
  close(dist(GAUNTLET, 2, 'overshoot').mean, 3, 1e-10)
  const d100 = dist(GAUNTLET, 100, 'overshoot').mean
  assert.ok(d100 > 25, `D100 needs ${d100}`)
  close(d100, 25.755, 1e-12)
  for (let n = 3; n <= 100; n++) assert.ok(dist(GAUNTLET, n, 'overshoot').mean > 3, `D${n}`)
})

test('Theorem 6: exact and bounce, every roll finishes with probability at most 1/n', () => {
  for (const b of someBoards) for (const rule of ['exact', 'bounce'] as const) for (const n of [2, 6, 20, 60, 99]) {
    const d = dist(b, n, rule)
    if (!Number.isFinite(d.mean)) continue
    assert.ok(d.mean >= n - 1e-9, `${b.id} ${rule} D${n}: ${d.mean}`)
    for (let t = 1; t < 300; t++) assert.ok(survAt(d, t) >= Math.pow(1 - 1 / n, t) - 1e-12)
    for (const N of [2, 3, 4]) assert.ok(race(new Array(N).fill(d)).meanRounds >= geometricRounds(n, N) - 1e-9)
  }
})

test('Corollary 6: with a D100 every token is Geometric(1/100) on any board', () => {
  for (const b of [...someBoards, ...[5, 6, 8, 9].map((s) => randomBoard(s, 12, 16))]) for (const rule of ['exact', 'bounce'] as const) {
    const d = dist(b, 100, rule)
    close(d.mean, 100, 1e-9, `${b.id} ${rule}`)
    for (let t = 0; t < 200; t++) close(survAt(d, t), Math.pow(0.99, t), 1e-9)
    close(race([d, d]).meanRounds, geometricRounds(100, 2), 1e-9)
    close(race([d, d]).meanRounds, 1 / (1 - 0.99 * 0.99), 1e-9)
    for (const N of [1, 2, 3, 4]) close(race(new Array(N).fill(d)).meanRolls, 100 * (1 - Math.pow(0.99, N)) / (1 - Math.pow(0.99, N)) , 0.02)
  }
})

test('Theorem 7: bounce and exact agree when no jump starts in the bounce zone', () => {
  for (const n of ALL_DICE) {
    const a = dist(bare(), n, 'exact')
    const c = dist(bare(), n, 'bounce')
    close(c.mean, a.mean, 1e-9, `bare D${n}`)
    for (let t = 0; t < 200; t++) close(survAt(c, t), survAt(a, t), 1e-9)
  }
  // A board whose jumps all start below 100 - n.
  const low = withJumps('low', { 4: 40, 20: 3, 33: 70, 62: 18, 71: 89 })
  for (const n of [2, 6, 10, 20, 28]) close(dist(low, n, 'bounce').mean, dist(low, n, 'exact').mean, 1e-9, `low D${n}`)
  // The hypothesis matters: Garden Party has snakes at 93, 95 and 98.
  assert.ok(dist(PRESETS[0], 6, 'bounce').mean > dist(PRESETS[0], 6, 'exact').mean + 0.5)
})

test('Theorem 8: bare board, exact landing, n + 2(m - n)/(n + 1) <= E[T] <= n + 2(m - 1)/(n + 1)', () => {
  for (let n = 2; n <= 99; n++) {
    const e = dist(bare(), n, 'exact').mean
    const { lower, upper } = exactBareBounds(n)
    assert.ok(e >= lower - 1e-9 && e <= upper + 1e-9, `D${n}: ${lower} <= ${e} <= ${upper}`)
  }
  // The bounds alone confine the solo optimum to D10..D19.
  const minUpper = Math.min(...ALL_DICE.filter((n) => n <= 99).map((n) => exactBareBounds(n).upper))
  const possible = ALL_DICE.filter((n) => n <= 99 && exactBareBounds(n).lower <= minUpper)
  assert.deepEqual([possible[0], possible.at(-1)], [10, 19])
  const all = ALL_DICE.map((n) => dist(bare(), n, 'exact').mean)
  assert.equal(ALL_DICE[all.indexOf(Math.min(...all))], 13)
  // D13 is within 2e-7 of 26 but not equal to it (the exact value is a fraction with a 96-digit denominator).
  close(Math.min(...all), 25.999999807186673, 1e-12)
  close(dist(bare(), 99, 'exact').mean, 100, 1e-9)
})

test('Theorem 8(b): renewal approximation n + (6m - 4n - 2)/(3(n + 1)) for dice small against the board', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8]) close(dist(bare(), n, 'exact').mean, renewalExactBare(n), 1e-10, `D${n}`)
  for (const n of ALL_DICE.filter((d) => d < 100)) close(exactBareRecurrence(n), dist(bare(), n, 'exact').mean, 1e-9, `recurrence D${n}`)
  close(dist(bare(), 10, 'exact').mean, renewalExactBare(10), 1e-9)
  close(dist(bare(), 13, 'exact').mean, renewalExactBare(13), 1e-8)
  assert.equal(renewalExactBare(13), 26)
  // The error dies off as the board grows (fixed die, m -> infinity).
  for (const n of [6, 13, 20]) {
    const err = [100, 200, 400].map((m) => Math.abs(exactBareRecurrence(n, m) - renewalExactBare(n, m)))
    assert.ok(err[2] < 1e-9 && err[1] <= err[0] + 1e-15, `D${n}: ${err}`)
  }
  // Minimising the approximation over real n gives n + 1 = sqrt(2m + 2/3): 13.17 for m = 100.
  close(Math.sqrt(200 + 2 / 3) - 1, 13.165, 1e-3)
})

test('Theorem 9: the Strategist on a bare board rolls the die equal to the distance; V(d) = H_d + 1/2', () => {
  const p = solvePolicy(bare(), 'exact', ALL_DICE)
  for (let s = 0; s < 100; s++) {
    const d = 100 - s
    close(p.value[s], strategistExactBare(d), 1e-10, `distance ${d}`)
    assert.equal(p.best[s], Math.max(2, d), `square ${s}`)
  }
  close(strategistExactBare(100), harmonic(100) + 0.5)
  close(p.value[0], 5.687377517639621, 1e-12)
  assert.equal(strategistExactBare(1), 2)
  // The identity used in the proof: sum_{k<d} V(k) = d (V(d) - 1) for d >= 2.
  for (let d = 2; d <= 100; d++) {
    let s = 0
    for (let k = 0; k < d; k++) s += strategistExactBare(k)
    close(s, d * (strategistExactBare(d) - 1), 1e-12)
  }
})

test('The Strategist with bounce does better than with exact landing on the bare board', () => {
  const e = solvePolicy(bare(), 'exact', ALL_DICE).value[0]
  const b = solvePolicy(bare(), 'bounce', ALL_DICE).value[0]
  assert.ok(b < e - 0.1, `bounce ${b} vs exact ${e}`)
  // From distance 50 a D51 bounces a miss of 51 to distance 1, so bounce has more ways to win.
  assert.ok(solvePolicy(bare(), 'bounce', ALL_DICE).value[50] < strategistExactBare(50))
})
