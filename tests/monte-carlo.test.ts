/** The exact numbers against plain simulation of the game (independent code path: src/sim.ts). */
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PRESETS } from '../src/boards.ts'
import { buildChain, finishDist } from '../src/markov.ts'
import { race } from '../src/multi.ts'
import { solvePolicy } from '../src/policy.ts'
import { monteCarlo } from '../src/sim.ts'
import { ALL_DICE, RULES } from '../src/types.ts'

const Z = 4.5 // fixed seeds, so this never flakes; 4.5 standard errors is a loose but honest bar

test('mean game length and seat-1 win rate agree with simulation', () => {
  for (const b of PRESETS) for (const rule of RULES) for (const [die, players] of [[6, 2], [20, 3], [100, 4]] as const) {
    const d = finishDist(buildChain(b, die, rule))
    const ex = race(new Array(players).fill(d))
    const games = 3000
    const mc = monteCarlo(b, rule, new Array(players).fill(die), games, 1000 + die * 7 + players, Math.ceil(40 * ex.meanRolls))
    assert.equal(mc.capped, 0)
    const z = (mc.meanRounds - ex.meanRounds) / mc.seRounds
    assert.ok(Math.abs(z) < Z, `${b.id} ${rule} D${die} ${players}p: exact ${ex.meanRounds}, simulated ${mc.meanRounds} (z ${z.toFixed(2)})`)
    const p = ex.seatWin[0]
    const zw = (mc.wins[0] / games - p) / Math.sqrt((p * (1 - p)) / games)
    assert.ok(Math.abs(zw) < Z, `${b.id} ${rule} D${die} ${players}p seat 1: exact ${p}, simulated ${mc.wins[0] / games}`)
  }
})

test('the Strategist policy simulates to its computed value', () => {
  for (const b of PRESETS.slice(0, 2)) for (const rule of RULES) {
    const p = solvePolicy(b, rule, ALL_DICE)
    const games = 4000
    const mc = monteCarlo(b, rule, [p.best], games, 4242)
    const z = (mc.meanRolls - p.value[0]) / mc.seRounds
    assert.ok(Math.abs(z) < Z, `${b.id} ${rule}: value ${p.value[0]}, simulated ${mc.meanRolls}`)
  }
})
