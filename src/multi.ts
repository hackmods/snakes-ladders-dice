/**
 * Several tokens race; nobody blocks anybody, so each token's finish time is independent.
 * Seat 0 rolls first. The game ends the moment any token reaches 100.
 * Past the end of the stored survival curves every curve decays geometrically, so the tail is summed exactly.
 */
import { survAt, type Dist } from './markov.ts'

export interface RaceStats {
  /** Expected rounds (every player rolls once per round; the last round may be cut short). */
  meanRounds: number
  /** Expected total rolls by everybody until the game ends. */
  meanRolls: number
  medianRounds: number
  p90Rounds: number
  /** P(game ends in round r), index r = 1..; index 0 unused. Truncated once negligible. */
  roundPmf: Float64Array
  /** Win chance for each seat in play order. */
  seatWin: number[]
}

export function race(dists: Dist[], pmfCap = 600): RaceStats {
  const N = dists.length
  const L = Math.max(...dists.map((d) => d.surv.length - 1))
  const prod = (r: number) => {
    let x = 1
    for (const d of dists) x *= survAt(d, r)
    return x
  }
  let meanRounds = 0
  let meanRolls = 0
  let medianRounds = 0
  let p90Rounds = 0
  const seatWin = new Array(N).fill(0)
  const pmf: number[] = [0]
  let a = dists.map((d) => survAt(d, 0))
  let q = 0
  let pa = prod(0)
  for (; q < L && pa > 1e-14; q++) {
    const b = dists.map((d) => survAt(d, q + 1))
    meanRounds += pa
    let x = pa
    for (let j = 0; j < N; j++) {
      // Not over after q*N + j rolls: seats < j rolled q+1 times, the rest q times.
      meanRolls += x
      if (a[j] > 0) {
        const winJ = (x * (a[j] - b[j])) / a[j]
        seatWin[j] += winJ
        x = (x * b[j]) / a[j]
      } else x = 0
    }
    const pb = prod(q + 1)
    if (pmf.length <= pmfCap) pmf.push(pa - pb)
    if (!medianRounds && pb <= 0.5) medianRounds = q + 1
    if (!p90Rounds && pb <= 0.1) p90Rounds = q + 1
    a = b
    pa = pb
  }
  if (pa > 1e-14) {
    // Geometric tail from round q on.
    const ratios = dists.map((d) => d.ratio)
    const R = ratios.reduce((p, x) => p * x, 1)
    if (R >= 1) {
      // Nobody can ever finish (Lemma 1).
      return { meanRounds: Infinity, meanRolls: Infinity, medianRounds: Infinity, p90Rounds: Infinity, roundPmf: Float64Array.from(pmf), seatWin: seatWin.map(() => NaN) }
    }
    const r = Math.min(R, 0.9999999)
    const tail = pa / (1 - r)
    meanRounds += tail
    let lead = 1
    for (let j = 0; j < N; j++) {
      meanRolls += tail * lead
      seatWin[j] += tail * lead * (1 - ratios[j])
      lead *= ratios[j]
    }
    const lr = Math.log(r)
    if (!medianRounds) medianRounds = q + Math.max(1, Math.ceil(Math.log(0.5 / pa) / lr))
    if (!p90Rounds) p90Rounds = q + Math.max(1, Math.ceil(Math.log(0.1 / pa) / lr))
  }
  if (!medianRounds) medianRounds = q
  if (!p90Rounds) p90Rounds = q
  const total = seatWin.reduce((s, x) => s + x, 0) || 1
  return {
    meanRounds,
    meanRolls,
    medianRounds,
    p90Rounds,
    roundPmf: Float64Array.from(pmf),
    seatWin: seatWin.map((x) => x / total),
  }
}

/** Live odds for a game in progress: dists are from each player's current square, rotated so index 0 rolls next. */
export function winOdds(dists: Dist[]): number[] {
  return race(dists, 0).seatWin
}
