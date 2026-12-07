/** sfc32: small, fast, seedable. Same seed, same game. */
export function makeRng(seed: number) {
  let a = 0x9e3779b9 ^ seed
  let b = 0x243f6a88 ^ (seed * 31)
  let c = 0xb7e15162 ^ (seed * 131)
  let d = 1 ^ seed
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0
    const t = (((a + b) | 0) + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) | 0
    return (t >>> 0) / 4294967296
  }
  for (let i = 0; i < 15; i++) next()
  return {
    next,
    /** Uniform integer 1..n. */
    roll: (n: number) => 1 + Math.floor(next() * n),
  }
}
export type Rng = ReturnType<typeof makeRng>

export function randomSeed() {
  return Math.floor(Math.random() * 1e9)
}
