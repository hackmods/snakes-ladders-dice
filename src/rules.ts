import { GOAL, type Board, type Rule } from './types.ts'

export interface Landing {
  /** Square reached by counting the roll (before any snake or ladder). */
  land: number
  /** Rolled past 100 under the exact rule, so the token did not move. */
  stayed: boolean
  /** Counted past 100 and back down (bounce rule). */
  bounced: boolean
}

export function advance(pos: number, roll: number, rule: Rule): Landing {
  const t = pos + roll
  if (t <= GOAL) return { land: t, stayed: false, bounced: false }
  if (rule === 'overshoot') return { land: GOAL, stayed: false, bounced: false }
  if (rule === 'exact') return { land: pos, stayed: true, bounced: false }
  // Bounce: 2*GOAL - t. With a D100 from 99 that is 1 at worst, never below.
  return { land: Math.max(1, 2 * GOAL - t), stayed: false, bounced: true }
}

export type JumpKind = 'snake' | 'ladder' | null

/** Follows snakes and ladders from a square (chains allowed, capped). */
export function resolve(board: Board, square: number): { final: number; kind: JumpKind } {
  let s = square
  let kind: JumpKind = null
  for (let i = 0; i < 20; i++) {
    const to = board.jumps[s]
    if (to === undefined || to === s) break
    if (kind === null) kind = to > s ? 'ladder' : 'snake'
    s = to
  }
  return { final: s, kind }
}

export function step(board: Board, pos: number, roll: number, rule: Rule) {
  const l = advance(pos, roll, rule)
  if (l.stayed) return { ...l, final: pos, kind: null as JumpKind }
  const r = resolve(board, l.land)
  return { ...l, final: r.final, kind: r.kind }
}
