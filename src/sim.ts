/** Monte Carlo: plays real games with a seeded RNG, to check the exact maths and for the demo. */
import { step, type JumpKind } from './rules.ts'
import { makeRng, type Rng } from './rng.ts'
import { GOAL, type Board, type Rule } from './types.ts'

/** A player either always rolls one die or picks per square (the strategist). */
export type DieChoice = number | Int32Array

export function dieFor(choice: DieChoice, pos: number) {
  return typeof choice === 'number' ? choice : choice[Math.min(pos, GOAL - 1)]
}

export interface TurnEvent {
  player: number
  die: number
  roll: number
  from: number
  land: number
  final: number
  kind: JumpKind
  stayed: boolean
  bounced: boolean
  won: boolean
}

export function takeTurn(board: Board, rule: Rule, player: number, pos: number, choice: DieChoice, rng: Rng): TurnEvent {
  const die = dieFor(choice, pos)
  const roll = rng.roll(die)
  const o = step(board, pos, roll, rule)
  return { player, die, roll, from: pos, land: o.land, final: o.final, kind: o.kind, stayed: o.stayed, bounced: o.bounced, won: o.final === GOAL }
}

export interface MonteCarlo {
  games: number
  meanRounds: number
  meanRolls: number
  seRounds: number
  wins: number[]
  snakes: number
  ladders: number
  capped: number
}

export function monteCarlo(board: Board, rule: Rule, players: DieChoice[], games: number, seed: number, maxRolls = 100000): MonteCarlo {
  const rng = makeRng(seed)
  const N = players.length
  const wins = new Array(N).fill(0)
  let sumR = 0
  let sumR2 = 0
  let sumRolls = 0
  let snakes = 0
  let ladders = 0
  let capped = 0
  const pos = new Array(N)
  for (let g = 0; g < games; g++) {
    pos.fill(0)
    let rolls = 0
    let winner = -1
    while (winner < 0 && rolls < maxRolls) {
      const p = rolls % N
      const e = takeTurn(board, rule, p, pos[p], players[p], rng)
      rolls++
      pos[p] = e.final
      if (e.kind === 'snake') snakes++
      else if (e.kind === 'ladder') ladders++
      if (e.won) winner = p
    }
    if (winner < 0) {
      capped++
      continue
    }
    wins[winner]++
    const rounds = Math.ceil(rolls / N)
    sumR += rounds
    sumR2 += rounds * rounds
    sumRolls += rolls
  }
  const done = games - capped || 1
  const meanRounds = sumR / done
  const varR = Math.max(0, sumR2 / done - meanRounds * meanRounds)
  return {
    games,
    meanRounds,
    meanRolls: sumRolls / done,
    seRounds: Math.sqrt(varR / done),
    wins,
    snakes: snakes / done,
    ladders: ladders / done,
    capped,
  }
}
