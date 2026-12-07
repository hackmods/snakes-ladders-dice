import { makeRng } from './rng.ts'
import { GOAL, type Board } from './types.ts'

const pairs = (list: [number, number][]) => Object.fromEntries(list) as Record<number, number>

export const PRESETS: Board[] = [
  {
    id: 'garden',
    name: 'Garden Party',
    blurb: 'The house board. 9 ladders, 10 snakes, and a nasty run of snakes in the 90s.',
    jumps: pairs([
      [3, 22], [8, 30], [17, 44], [28, 77], [36, 57], [51, 72], [63, 81], [71, 92], [80, 99],
      [25, 5], [34, 12], [47, 19], [56, 38], [69, 33], [75, 54], [87, 24], [93, 68], [95, 73], [98, 79],
    ]),
  },
  {
    id: 'pit',
    name: 'Viper Pit',
    blurb: '4 short ladders, 16 snakes. Long games, lots of drama.',
    jumps: pairs([
      [4, 18], [21, 39], [44, 61], [66, 83],
      [16, 6], [27, 9], [33, 14], [41, 23], [49, 11], [54, 35], [58, 40], [64, 47], [70, 52],
      [76, 37], [81, 62], [86, 68], [89, 51], [92, 74], [96, 77], [99, 63],
    ]),
  },
  {
    id: 'sky',
    name: 'Skyline',
    blurb: '12 big ladders and 4 snakes. Built for speed.',
    jumps: pairs([
      [2, 26], [7, 31], [13, 46], [19, 58], [24, 49], [32, 67], [38, 62], [43, 79], [53, 85], [59, 76], [64, 91], [72, 94],
      [47, 28], [69, 41], [88, 57], [97, 78],
    ]),
  },
  {
    id: 'blank',
    name: 'Bare Board',
    blurb: 'No snakes, no ladders. Pure dice maths.',
    jumps: {},
  },
]

/** A random board from a seed. No square is used twice and nothing chains. */
export function randomBoard(seed: number, ladders = 8, snakes = 10): Board {
  const rng = makeRng(seed)
  const used = new Set<number>([0, GOAL])
  const jumps: Record<number, number> = {}
  const pick = (lo: number, hi: number) => lo + Math.floor(rng.next() * (hi - lo + 1))
  const place = (up: boolean) => {
    for (let tries = 0; tries < 400; tries++) {
      const len = pick(6, 45)
      const from = up ? pick(1, GOAL - 1 - 6) : pick(10, GOAL - 1)
      const to = up ? from + len : from - len
      if (to < 1 || to > GOAL - 1) continue
      if (used.has(from) || used.has(to)) continue
      used.add(from)
      used.add(to)
      jumps[from] = to
      return
    }
  }
  for (let i = 0; i < ladders; i++) place(true)
  for (let i = 0; i < snakes; i++) place(false)
  return {
    id: `random-${seed}`,
    name: `Random #${seed}`,
    blurb: `${ladders} ladders and ${snakes} snakes, placed from seed ${seed}.`,
    jumps,
  }
}

export function formatJumps(jumps: Record<number, number>) {
  const list = Object.entries(jumps).map(([a, b]) => [Number(a), b] as const)
  const up = list.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0])
  const down = list.filter(([a, b]) => b < a).sort((x, y) => x[0] - y[0])
  return [...up, ...down].map(([a, b]) => `${a}-${b}`).join(', ')
}

/** "3-22, 25-5" → jumps. Returns problems instead of throwing. */
export function parseJumps(text: string): { jumps: Record<number, number>; errors: string[] } {
  const jumps: Record<number, number> = {}
  const errors: string[] = []
  const norm = text.replace(/\s*(?:->|→|>|\bto\b|-)\s*/gi, '-')
  const parts = norm.split(/[\s,;]+/).filter(Boolean)
  for (const part of parts) {
    const m = part.match(/^(\d{1,3})-(\d{1,3})$/)
    if (!m) {
      errors.push(`“${part}” is not like 3-22`)
      continue
    }
    const a = Number(m[1])
    const b = Number(m[2])
    if (a < 1 || a > 99) errors.push(`${a}: a snake or ladder must start on 1–99`)
    else if (b < 1 || b > 100) errors.push(`${a}-${b}: it must end on 1–100`)
    else if (a === b) errors.push(`${a}-${b} goes nowhere`)
    else if (jumps[a] !== undefined) errors.push(`${a} is used twice`)
    else jumps[a] = b
  }
  return { jumps, errors }
}

export function counts(board: Board) {
  let ladders = 0
  let snakes = 0
  for (const [a, b] of Object.entries(board.jumps)) {
    if (b > Number(a)) ladders++
    else snakes++
  }
  return { ladders, snakes }
}

/** Stable key for caching results. */
export function boardKey(board: Board) {
  return formatJumps(board.jumps) || 'blank'
}
