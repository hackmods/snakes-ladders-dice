import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PRESETS, formatJumps, parseJumps, randomBoard } from '../src/boards.ts'
import { buildChain } from '../src/markov.ts'
import { advance, resolve, step } from '../src/rules.ts'
import { ALL_DICE, RULES } from '../src/types.ts'
import { withJumps } from './helpers.ts'

test('advance: the three end rules', () => {
  assert.deepEqual(advance(95, 5, 'exact'), { land: 100, stayed: false, bounced: false })
  assert.deepEqual(advance(95, 6, 'exact'), { land: 95, stayed: true, bounced: false })
  assert.deepEqual(advance(95, 6, 'bounce'), { land: 99, stayed: false, bounced: true })
  assert.deepEqual(advance(95, 6, 'overshoot'), { land: 100, stayed: false, bounced: false })
  // The deepest bounce on a D100: from 99, a roll of 100 counts to 199 and back to 1.
  assert.equal(advance(99, 100, 'bounce').land, 1)
})

test('resolve follows chains and reports the first jump kind', () => {
  const b = withJumps('chain', { 10: 30, 30: 5, 50: 40 })
  assert.deepEqual(resolve(b, 10), { final: 5, kind: 'ladder' })
  assert.deepEqual(resolve(b, 50), { final: 40, kind: 'snake' })
  assert.deepEqual(resolve(b, 11), { final: 11, kind: null })
  assert.equal(step(b, 4, 6, 'exact').final, 5)
})

test('every transition row is a probability distribution', () => {
  for (const b of [...PRESETS, randomBoard(7)]) {
    for (const rule of RULES) {
      for (const die of [2, 6, 17, 100]) {
        const c = buildChain(b, die, rule)
        c.rows.forEach((row, s) => {
          const sum = row.p.reduce((a, x) => a + x, 0)
          assert.ok(Math.abs(sum - 1) < 1e-12, `${b.id} ${rule} D${die} square ${s}: sum ${sum}`)
          for (const t of row.to) assert.ok(t >= 0 && t <= 100)
        })
      }
    }
  }
})

test('dice run from D2 to D100', () => {
  assert.equal(ALL_DICE[0], 2)
  assert.equal(ALL_DICE.at(-1), 100)
  assert.equal(ALL_DICE.length, 99)
})

test('board text format round-trips', () => {
  for (const b of PRESETS) assert.deepEqual(parseJumps(formatJumps(b.jumps)).jumps, b.jumps)
  assert.ok(parseJumps('5-5').errors.length > 0)
})

test('preset boards have no jump onto or off 100 (needed by Theorems 6 and 7)', () => {
  for (const b of PRESETS) for (const [a, t] of Object.entries(b.jumps)) assert.ok(Number(a) < 100 && t < 100, `${b.id} ${a}->${t}`)
})
