/** Shared analysis: the numbers behind every table, figure and claim in the paper. */
import { PRESETS } from './boards.ts'
import { buildChain, finishDist, type Dist } from './markov.ts'
import { race, type RaceStats } from './multi.ts'
import { ALL_DICE, RULES, type Board, type Rule } from './types.ts'

export const BOARDS = PRESETS
export const board = (id: string) => {
  const b = PRESETS.find((x) => x.id === id)
  if (!b) throw new Error(`no board ${id}`)
  return b
}

/**
 * Proposition 5's counterexample: a ladder 2 -> 99 and a snake on every square 3..98 back to 1.
 * Under pass-to-win a D2 finishes in 3 rolls on average; a D100 needs far more.
 */
export const GAUNTLET: Board = {
  id: 'gauntlet',
  name: 'Gauntlet',
  blurb: 'Ladder 2->99; snakes on 3..98 down to 1.',
  jumps: Object.fromEntries([[2, 99], ...Array.from({ length: 96 }, (_, i) => [i + 3, 1])]),
}

export interface Cell {
  board: string
  rule: Rule
  die: number
  dist: Dist
  race: Record<number, RaceStats>
}

const cache = new Map<string, Cell[]>()

/** Every die for one board and rule, with races for the given player counts. */
export function sweep(b: Board, rule: Rule, players: number[] = [1, 2, 3, 4]): Cell[] {
  const key = `${b.id}|${rule}|${players.join(',')}`
  const hit = cache.get(key)
  if (hit) return hit
  const out = ALL_DICE.map((die) => {
    const dist = finishDist(buildChain(b, die, rule))
    const r: Record<number, RaceStats> = {}
    for (const n of players) r[n] = race(new Array(n).fill(dist), 400)
    return { board: b.id, rule, die, dist, race: r }
  })
  cache.set(key, out)
  return out
}

export function best(cells: Cell[], n: number) {
  return cells.reduce((a, c) => (c.race[n].meanRounds < a.race[n].meanRounds ? c : a))
}

export { ALL_DICE, RULES }
