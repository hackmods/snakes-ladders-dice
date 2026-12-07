/**
 * Regenerates every data file and figure in the repository.
 *   node scripts/reproduce.ts          write data/ and figures/
 *   node scripts/reproduce.ts --check  regenerate in memory and fail if anything differs from the committed files
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOARDS, GAUNTLET, best, board, sweep } from '../src/analysis.ts'
import { formatJumps, randomBoard } from '../src/boards.ts'
import { buildChain, finishDist } from '../src/markov.ts'
import { race } from '../src/multi.ts'
import { solvePolicy } from '../src/policy.ts'
import { monteCarlo } from '../src/sim.ts'
import { SERIES, boardSvg, lineChart } from '../src/svg.ts'
import { exactBareBounds, geometricRounds, renewalExactBare, strategistExactBare } from '../src/theory.ts'
import { ALL_DICE, RULE_INFO, RULES, DND_DICE } from '../src/types.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const check = process.argv.includes('--check')
const files = new Map<string, string>()
const put = (rel: string, text: string) => files.set(rel, text.endsWith('\n') ? text : text + '\n')
const num = (x: number, sig = 10) => (Number.isFinite(x) ? String(+x.toPrecision(sig)) : x > 0 ? 'Infinity' : 'NaN')
const csv = (head: string[], rows: (string | number)[][]) => [head.join(','), ...rows.map((r) => r.map((v) => (typeof v === 'number' ? num(v) : v)).join(','))].join('\n')
const log = (s: string) => process.stdout.write(s + '\n')

// ---------------------------------------------------------------- boards
put(
  'data/boards.json',
  JSON.stringify(
    [...BOARDS, GAUNTLET].map((b) => ({ id: b.id, name: b.name, blurb: b.blurb, jumps: formatJumps(b.jumps) })),
    null,
    2,
  ),
)

// ---------------------------------------------------------------- main sweep
log('sweep: 4 boards x 3 rules x 99 dice x 1-4 players')
const rows: (string | number)[][] = []
const bestRows: (string | number)[][] = []
for (const b of BOARDS) {
  for (const rule of RULES) {
    const cells = sweep(b, rule)
    for (const c of cells) {
      for (const n of [1, 2, 3, 4]) {
        const r = c.race[n]
        rows.push([b.id, rule, c.die, n, r.meanRounds, r.meanRolls, r.medianRounds, r.p90Rounds, ...[0, 1, 2, 3].map((i) => (i < n ? r.seatWin[i] : '')), c.dist.snakes, c.dist.ladders])
      }
    }
    for (const n of [1, 2, 3, 4]) {
      const bc = best(cells, n)
      const tt = DND_DICE.map((d) => cells[d - 2]).reduce((a, x) => (x.race[n].meanRounds < a.race[n].meanRounds ? x : a))
      bestRows.push([b.id, rule, n, bc.die, bc.race[n].meanRounds, tt.die, tt.race[n].meanRounds, cells[4].race[n].meanRounds, cells[98].race[n].meanRounds])
    }
  }
}
put('data/results.csv', csv(['board', 'rule', 'die', 'players', 'mean_rounds', 'mean_rolls', 'median_rounds', 'p90_rounds', 'seat1_win', 'seat2_win', 'seat3_win', 'seat4_win', 'snakes_per_token', 'ladders_per_token'], rows))
put('data/best-die.csv', csv(['board', 'rule', 'players', 'best_die', 'best_mean_rounds', 'best_dnd_die', 'best_dnd_mean_rounds', 'd6_mean_rounds', 'd100_mean_rounds'], bestRows))

// ---------------------------------------------------------------- the D&D dice filter: D2, D4, D6, D8, D12, D20, D100 only
const dndRows: (string | number)[][] = []
for (const b of BOARDS) for (const rule of RULES) for (const n of [1, 2, 3, 4]) {
  const cells = sweep(b, rule)
  const vals = DND_DICE.map((d) => cells[d - 2].race[n].meanRounds)
  const i = vals.indexOf(Math.min(...vals))
  dndRows.push([b.id, rule, n, ...vals, `D${DND_DICE[i]}`, best(cells, n).die, best(cells, n).race[n].meanRounds])
}
put('data/dnd-dice.csv', csv(['board', 'rule', 'players', ...DND_DICE.map((d) => `d${d}_mean_rounds`), 'best_dnd_die', 'best_any_die', 'best_any_mean_rounds'], dndRows))

// ---------------------------------------------------------------- bare board: bounds and scaling
const blank = board('blank')
log('bare board: bounds and player scaling')
const bareExact = ALL_DICE.map((d) => finishDist(buildChain(blank, d, 'exact')))
put(
  'data/bare-exact-bounds.csv',
  csv(
    ['die', 'expected_rolls', 'lower_bound', 'upper_bound', 'renewal_approximation'],
    ALL_DICE.filter((d) => d <= 99).map((d) => {
      const bd = exactBareBounds(d)
      return [d, bareExact[d - 2].mean, bd.lower, bd.upper, renewalExactBare(d)]
    }),
  ),
)
const scaling: (string | number)[][] = []
for (let N = 1; N <= 8; N++) {
  const r = bareExact.map((d) => race(new Array(N).fill(d), 0).meanRounds)
  const i = r.indexOf(Math.min(...r))
  scaling.push([N, ALL_DICE[i], r[i], Math.sqrt(200 * N) - 1])
}
put('data/bare-exact-scaling.csv', csv(['players', 'best_die', 'mean_rounds', 'sqrt_2mN_minus_1'], scaling))

// ---------------------------------------------------------------- strategist
log('strategist: policy iteration on every board and rule')
const stratRows: (string | number)[][] = []
const policies = new Map<string, ReturnType<typeof solvePolicy>>()
for (const b of BOARDS) {
  for (const rule of RULES) {
    for (const set of ['any', 'dnd'] as const) {
      const p = solvePolicy(b, rule, set === 'any' ? ALL_DICE : DND_DICE)
      policies.set(`${b.id}|${rule}|${set}`, p)
      const bf = p.fixed.reduce((a, x) => (x.mean < a.mean ? x : a))
      stratRows.push([b.id, rule, set, p.value[0], bf.die, bf.mean, Array.from(p.best).join(' ')])
    }
  }
}
put('data/strategist.csv', csv(['board', 'rule', 'dice', 'expected_rolls_from_start', 'best_fixed_die', 'best_fixed_expected_rolls', 'best_die_by_square_0_to_99'], stratRows))

// ---------------------------------------------------------------- verification
log('verification: linear solve vs forward iteration, Monte Carlo coverage, theorem checks')
let maxRel = 0
for (const b of BOARDS) for (const rule of RULES) {
  const p = policies.get(`${b.id}|${rule}|any`)!
  const cells = sweep(b, rule)
  for (let i = 0; i < ALL_DICE.length; i++) {
    const a = cells[i].dist.mean
    const s = p.fixed[i].mean
    if (Number.isFinite(a)) maxRel = Math.max(maxRel, Math.abs(a - s) / s)
  }
}
let inside = 0
let total = 0
let worstZ = 0
const mcRows: (string | number)[][] = []
for (const b of BOARDS) for (const rule of RULES) for (const die of [2, 6, 13, 20, 50, 100]) {
  const ex = sweep(b, rule)[die - 2].race[2]
  const games = Math.max(100, Math.min(4000, Math.floor(2e7 / ex.meanRolls)))
  const mc = monteCarlo(b, rule, [die, die], games, 7919 * die + b.id.length * 31 + rule.length, Math.ceil(40 * ex.meanRolls))
  if (mc.capped) throw new Error(`capped games in ${b.id} ${rule} D${die}`)
  const z = (mc.meanRounds - ex.meanRounds) / (mc.seRounds || 1)
  worstZ = Math.max(worstZ, Math.abs(z))
  total++
  if (Math.abs(z) <= 1.96) inside++
  mcRows.push([b.id, rule, die, games, ex.meanRounds, mc.meanRounds, mc.seRounds, z])
}
put('data/monte-carlo.csv', csv(['board', 'rule', 'die', 'games', 'exact_mean_rounds', 'simulated_mean_rounds', 'standard_error', 'z'], mcRows))

// Theorem checks on the bare board and the D100.
const strat = policies.get('blank|exact|any')!
const harmonicGap = Math.max(...Array.from({ length: 99 }, (_, s) => Math.abs(strat.value[s] - strategistExactBare(100 - s))))
const harmonicPolicy = Array.from({ length: 99 }, (_, s) => strat.best[s] === Math.max(2, 100 - s)).every(Boolean)
let geomGap = 0
for (const b of BOARDS) for (const rule of ['exact', 'bounce'] as const) {
  const d = sweep(b, rule)[98]
  for (const n of [1, 2, 3, 4]) geomGap = Math.max(geomGap, Math.abs(d.race[n].meanRounds - geometricRounds(100, n)) / geometricRounds(100, n))
}
let boundsHold = true
for (let d = 2; d <= 99; d++) {
  const bd = exactBareBounds(d)
  const e = bareExact[d - 2].mean
  if (e < bd.lower - 1e-9 || e > bd.upper + 1e-9) boundsHold = false
}
let bounceEqualsExact = 0
for (let d = 2; d <= 100; d++) bounceEqualsExact = Math.max(bounceEqualsExact, Math.abs(sweep(blank, 'bounce')[d - 2].dist.mean - bareExact[d - 2].mean))
let passMonotone = true
const bp = sweep(blank, 'overshoot')
for (let i = 1; i < bp.length; i++) for (const n of [1, 2, 3, 4]) if (bp[i].race[n].meanRounds > bp[i - 1].race[n].meanRounds + 1e-9) passMonotone = false
let seatOrder = true
for (const b of BOARDS) for (const rule of RULES) for (const c of sweep(b, rule)) for (const n of [2, 3, 4]) {
  const w = c.race[n].seatWin
  for (let i = 1; i < n; i++) if (w[i] > w[i - 1] + 1e-12) seatOrder = false
}
const g2 = finishDist(buildChain(GAUNTLET, 2, 'overshoot')).mean
const g100 = finishDist(buildChain(GAUNTLET, 100, 'overshoot')).mean
const ONE_LADDER = { id: 'one-ladder', name: 'One ladder', blurb: 'A single ladder 2->99.', jumps: { 2: 99 } }
const one = (n: number) => finishDist(buildChain(ONE_LADDER, n, 'overshoot')).mean
let traps = 0
const TRAP_SEEDS = 200
for (let seed = 1; seed <= TRAP_SEEDS; seed++) if (!Number.isFinite(finishDist(buildChain(randomBoard(seed), 2, 'exact')).mean)) traps++

const verification = {
  forward_iteration_vs_linear_solve_max_relative_difference: +maxRel.toPrecision(3),
  monte_carlo_configurations: total,
  monte_carlo_within_95pct_interval: inside,
  monte_carlo_largest_abs_z: +worstZ.toPrecision(3),
  theorem6_d100_geometric_max_relative_difference: +geomGap.toPrecision(3),
  theorem7_bounce_equals_exact_on_bare_board_max_abs_difference: +bounceEqualsExact.toPrecision(3),
  theorem4_pass_rule_bare_board_monotone: passMonotone,
  theorem2_seat_order_holds_everywhere: seatOrder,
  theorem8_bounds_hold_for_all_dice: boundsHold,
  theorem8b_renewal_error_d13: +(bareExact[11].mean - renewalExactBare(13)).toPrecision(3),
  theorem9_value_max_abs_difference: +harmonicGap.toPrecision(3),
  theorem9_policy_is_die_equals_distance: harmonicPolicy,
  proposition5a_one_ladder_pass_d2_expected_rolls: +one(2).toPrecision(10),
  proposition5a_one_ladder_pass_d3_expected_rolls: +one(3).toPrecision(10),
  proposition5a_one_ladder_pass_d100_expected_rolls: +one(100).toPrecision(10),
  proposition5_gauntlet_pass_d2_expected_rolls: +g2.toPrecision(10),
  proposition5_gauntlet_pass_d100_expected_rolls: +g100.toPrecision(10),
  lemma1_random_boards_where_d2_never_finishes: traps,
  lemma1_random_boards_checked: TRAP_SEEDS,
}
put('data/verification.json', JSON.stringify(verification, null, 2))

// ---------------------------------------------------------------- summary for the paper
const bestOf = (id: string, rule: (typeof RULES)[number], n: number) => {
  const c = best(sweep(board(id), rule), n)
  return { die: c.die, mean: +c.race[n].meanRounds.toPrecision(6) }
}
const summary = {
  best: Object.fromEntries(BOARDS.map((b) => [b.id, Object.fromEntries(RULES.map((r) => [r, Object.fromEntries([1, 2, 3, 4].map((n) => [n, bestOf(b.id, r, n)]))]))])),
  garden_d6_2p: Object.fromEntries(RULES.map((r) => [r, +sweep(board('garden'), r)[4].race[2].meanRounds.toPrecision(6)])),
  garden_d100_2p: Object.fromEntries(RULES.map((r) => [r, +sweep(board('garden'), r)[98].race[2].meanRounds.toPrecision(6)])),
  pit_d2_exact_2p: +sweep(board('pit'), 'exact')[0].race[2].meanRounds.toPrecision(6),
  garden_seat1_d6_exact: Object.fromEntries([2, 3, 4].map((n) => [n, +sweep(board('garden'), 'exact')[4].race[n].seatWin[0].toPrecision(6)])),
  garden_seat1_d100_pass: Object.fromEntries([2, 3, 4].map((n) => [n, +sweep(board('garden'), 'overshoot')[98].race[n].seatWin[0].toPrecision(6)])),
  strategist: Object.fromEntries(stratRows.map((r) => [`${r[0]}|${r[1]}|${r[2]}`, { value: +(r[3] as number).toPrecision(6), best_fixed_die: r[4], best_fixed: +(r[5] as number).toPrecision(6) }])),
  bare_exact_best_solo: { die: ALL_DICE[bareExact.map((d) => d.mean).indexOf(Math.min(...bareExact.map((d) => d.mean)))], mean: +Math.min(...bareExact.map((d) => d.mean)).toPrecision(12) },
}
put('data/summary.json', JSON.stringify(summary, null, 2))

// ---------------------------------------------------------------- figures
log('figures')
const dieTicks = [2, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
const dfmt = (v: number) => `D${v}`
const garden = board('garden')
put('figures/boards.svg', boardsGrid())
put(
  'figures/fig1-garden-rules.svg',
  lineChart({
    title: 'Average game length for every die (Garden Party, 2 players)',
    subtitle: 'Exact values. A round is every player rolling once. Dots mark the fastest die for each rule.',
    xs: ALL_DICE,
    lines: RULES.map((r) => ({ label: RULE_INFO[r].label, values: sweep(garden, r).map((c) => c.race[2].meanRounds) })),
    markers: RULES.map((r, i) => ({ line: i, x: best(sweep(garden, r), 2).die, label: `D${best(sweep(garden, r), 2).die}` })),
    xLabel: 'Die size (number of faces)',
    yLabel: 'Expected rounds (log scale)',
    log: true,
    xTicks: dieTicks,
    xFormat: dfmt,
  }),
)
put(
  'figures/fig2-boards-exact.svg',
  lineChart({
    title: 'Exact landing on four boards (2 players)',
    subtitle: 'Every curve meets at D100: 1/(1 - 0.99^2) = 50.25 rounds on any board (Corollary 6).',
    xs: ALL_DICE,
    lines: BOARDS.map((b) => ({ label: b.name, values: sweep(b, 'exact').map((c) => c.race[2].meanRounds) })),
    markers: BOARDS.map((b, i) => ({ line: i, x: best(sweep(b, 'exact'), 2).die, label: `D${best(sweep(b, 'exact'), 2).die}` })),
    xLabel: 'Die size (number of faces)',
    yLabel: 'Expected rounds (log scale)',
    log: true,
    xTicks: dieTicks,
    xFormat: dfmt,
  }),
)
const bdice = ALL_DICE.filter((d) => d <= 40)
put(
  'figures/fig3-bare-bounds.svg',
  lineChart({
    title: 'Bare board, exact landing: the exact value sits inside the Theorem 8 bounds',
    subtitle: 'Bounds n + 2(m - n)/(n + 1) and n + 2(m - 1)/(n + 1), m = 100. Together they rule out every die outside D10-D19.',
    xs: bdice,
    lines: [
      { label: 'Upper bound', values: bdice.map((d) => exactBareBounds(d).upper), dashed: true, color: '#8a909c' },
      { color: SERIES[0], label: 'E[T] exact', values: bdice.map((d) => bareExact[d - 2].mean) },
      { label: 'Lower bound', values: bdice.map((d) => exactBareBounds(d).lower), dashed: true, color: '#b3b8c2' },
    ],
    band: { lower: bdice.map((d) => exactBareBounds(d).lower), upper: bdice.map((d) => exactBareBounds(d).upper), label: '' },
    markers: [{ line: 1, x: 13, label: 'D13: 26 rolls' }],
    xLabel: 'Die size (number of faces)',
    yLabel: 'Expected rolls, one player',
    xTicks: [2, 5, 10, 15, 20, 25, 30, 35, 40],
    xFormat: dfmt,
    yMin: 20,
  }),
)
put(
  'figures/fig4-scaling.svg',
  lineChart({
    title: 'More players, bigger best die (bare board, exact landing)',
    subtitle: 'Optimal die for N players against the heuristic sqrt(2mN) - 1.',
    xs: scaling.map((r) => r[0] as number),
    lines: [
      { label: 'Optimal die', values: scaling.map((r) => r[1] as number) },
      { label: 'sqrt(2mN) - 1', values: scaling.map((r) => r[3] as number), dashed: true },
    ],
    xLabel: 'Players N',
    yLabel: 'Die size (faces)',
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8],
    yMin: 0,
    yMax: 40,
  }),
)
put(
  'figures/fig5-seat-advantage.svg',
  lineChart({
    title: 'How much is rolling first worth? (Garden Party, 2 players)',
    subtitle: 'Seat 1 win chance minus a fair 50%. Never negative (Theorem 2); large when games are short.',
    xs: ALL_DICE,
    lines: RULES.map((r) => ({ label: RULE_INFO[r].label, values: sweep(garden, r).map((c) => (c.race[2].seatWin[0] - 0.5) * 100) })),
    xLabel: 'Die size (number of faces)',
    yLabel: 'Seat 1 edge (percentage points)',
    xTicks: dieTicks,
    xFormat: dfmt,
    yFormat: (v) => `+${Math.round(v)}`,
    yMin: 0,
  }),
)
{
  const p = policies.get('garden|exact|any')!
  const sources = new Set(Object.keys(garden.jumps).map(Number))
  const lo = Math.log(2)
  const hi = Math.log(100)
  put(
    'figures/fig6-strategist-garden.svg',
    boardSvg(garden, {
      title: 'Strategist, Garden Party, exact landing: best die on each square',
      label: (sq) => (sq === 100 || sources.has(sq) ? undefined : `D${p.best[sq]}`),
      shade: (sq) => (sq === 100 || sources.has(sq) ? undefined : (Math.log(p.best[sq]) - lo) / (hi - lo)),
      size: 640,
    }),
  )
}
{
  // D&D dice only, evenly spaced so each die gets its own column.
  const idx = DND_DICE.map((_, i) => i)
  const series = RULES.map((r) => DND_DICE.map((d) => sweep(garden, r)[d - 2].race[2].meanRounds))
  put(
    'figures/fig7-dnd-dice.svg',
    lineChart({
      title: 'D&D dice only (Garden Party, 2 players)',
      subtitle: 'D2, D4, D6, D8, D12, D20 and D100. Dots mark the fastest D&D die for each rule.',
      xs: idx,
      lines: RULES.map((r, i) => ({ label: RULE_INFO[r].label, values: series[i] })),
      markers: RULES.map((_, i) => {
        const k = series[i].indexOf(Math.min(...series[i]))
        return { line: i, x: k, label: `D${DND_DICE[k]}` }
      }),
      xLabel: 'Die',
      yLabel: 'Expected rounds (log scale)',
      log: true,
      xTicks: idx,
      xFormat: (v) => `D${DND_DICE[v]}`,
    }),
  )
}

function boardsGrid() {
  // Four boards side by side as one SVG.
  const parts = BOARDS.map((b, i) => {
    const inner = boardSvg(b, { title: b.name, size: 300 })
      .replace(/^<svg[^>]*>/, '')
      .replace(/<\/svg>\s*$/, '')
    const x = (i % 2) * 330
    const y = Math.floor(i / 2) * 345
    return `<g transform="translate(${x + 8},${y + 40}) scale(0.5)">${inner}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 668 720" width="668" height="720" font-family="Inter, 'Segoe UI', Helvetica, Arial, sans-serif" role="img" aria-label="The four boards"><rect width="668" height="720" fill="#ffffff"/>${parts.join('')}</svg>\n`
}

// ---------------------------------------------------------------- write or check
let bad = 0
for (const [rel, text] of files) {
  const path = join(root, rel)
  if (check) {
    const cur = existsSync(path) ? readFileSync(path, 'utf8').replace(/\r\n/g, '\n') : null
    if (cur !== text) {
      bad++
      log(`DIFFERS: ${rel}`)
    }
  } else {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
}
log(check ? (bad ? `${bad} file(s) differ from a fresh run` : `all ${files.size} files reproduce exactly`) : `wrote ${files.size} files`)
log(JSON.stringify(verification, null, 2))
if (bad) process.exit(1)
