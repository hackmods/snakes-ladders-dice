export const CELL = 60
export const BOARD_PX = CELL * 10

/** Centre of a square (1..100), boustrophedon from the bottom-left. Square 0 sits on the start strip. */
export function squareXY(n: number): { x: number; y: number } {
  if (n <= 0) return { x: CELL * 0.5, y: BOARD_PX + 26 }
  const idx = Math.min(n, 100) - 1
  const row = Math.floor(idx / 10)
  const col = row % 2 === 0 ? idx % 10 : 9 - (idx % 10)
  return { x: col * CELL + CELL / 2, y: (9 - row) * CELL + CELL / 2 }
}

/** Smooth path through points (Catmull-Rom to cubic Bézier). */
