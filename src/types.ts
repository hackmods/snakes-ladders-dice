/** Square 0 is off the board (start). Square 100 is the goal. */
export const GOAL = 100

export type Rule = 'exact' | 'bounce' | 'overshoot'
export const RULES: Rule[] = ['exact', 'bounce', 'overshoot']

export const RULE_INFO: Record<Rule, { label: string; short: string; blurb: string }> = {
  exact: {
    label: 'Exact landing',
    short: 'Exact',
    blurb: 'You must land on 100 exactly. Roll too high and you stay where you are.',
  },
  bounce: {
    label: 'Bounce back',
    short: 'Bounce',
    blurb: 'Count up to 100 and back down with what is left over. Snakes still bite on the way back.',
  },
  overshoot: {
    label: 'Pass to win',
    short: 'Pass',
    blurb: 'Reach or pass 100 and you win. No exact roll needed.',
  },
}

/** Jumps map a square to where it sends you: up for a ladder, down for a snake. */
export interface Board {
  id: string
  name: string
  blurb: string
  jumps: Record<number, number>
}

export const MIN_DIE = 2
export const MAX_DIE = 100
export const ALL_DICE: number[] = Array.from({ length: MAX_DIE - MIN_DIE + 1 }, (_, i) => i + MIN_DIE)
/** The dice you could actually buy at a game store. */
/** The standard D&D-style set used for the "D&D dice" filter. */
export const DND_DICE = [2, 4, 6, 8, 12, 20, 100]
