/** Closed forms and bounds proved in the paper (paper/paper.md). m is the goal square (100). */

export function harmonic(d: number): number {
  let h = 0
  for (let k = 1; k <= d; k++) h += 1 / k
  return h
}

/** Theorem 3: pass-to-win, bare board, n >= m - 1: E[T] = (1 + 1/n)^(m-1). */
export function passBareMean(n: number, m = 100): number {
  if (n < m - 1) throw new RangeError('closed form needs n >= m - 1')
  return Math.pow(1 + 1 / n, m - 1)
}

/** Theorem 8: exact landing, bare board, 2 <= n <= m - 1. */
export function exactBareBounds(n: number, m = 100): { lower: number; upper: number } {
  return { lower: n + (2 * (m - n)) / (n + 1), upper: n + (2 * (m - 1)) / (n + 1) }
}

/** Corollary 6: with n >= m (exact or bounce, no ladder onto m) each token is Geometric(1/n). Expected rounds for N players. */
export function geometricRounds(n: number, N: number): number {
  return 1 / (1 - Math.pow(1 - 1 / n, N))
}

/**
 * Theorem 9: free choice of die from D2..Dm before every roll, exact landing, bare board.
 * Optimal expected rolls from distance d: V(0) = 0, V(1) = 2, V(d) = H_d + 1/2 for d >= 2.
 */
export function strategistExactBare(d: number): number {
  if (d === 0) return 0
  if (d === 1) return 2
  return harmonic(d) + 0.5
}

/** Exact landing, bare board of size m: expected rolls by the distance recurrence V(d) = n for 1 <= d <= n, V(d) = 1 + mean of V(d-1..d-n) above. */
export function exactBareRecurrence(n: number, m = 100): number {
  const V = new Float64Array(m + 1)
  for (let d = 1; d <= m; d++) {
    if (d <= n) V[d] = n
    else {
      let s = 0
      for (let r = 1; r <= n; r++) s += V[d - r]
      V[d] = 1 + s / n
    }
  }
  return V[m]
}

/** Theorem 8(b): renewal approximation of the same value, n + (6m - 4n - 2) / (3(n + 1)). Exact as m -> infinity. */
export function renewalExactBare(n: number, m = 100): number {
  return n + (6 * m - 4 * n - 2) / (3 * (n + 1))
}
