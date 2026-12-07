import { strict as assert } from 'node:assert'
import type { Board } from '../src/types.ts'

export function close(actual: number, expected: number, rel = 1e-9, msg = '') {
  const tol = rel * Math.max(1, Math.abs(expected))
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} expected ${expected}, got ${actual} (tolerance ${tol})`)
}

export const bare = (id = 'bare-test'): Board => ({ id, name: id, blurb: '', jumps: {} })
export const withJumps = (id: string, jumps: Record<number, number>): Board => ({ id, name: id, blurb: '', jumps })
