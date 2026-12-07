/** The numbers quoted in paper/paper.md must match the generated data (run `npm run reproduce` after changing the maths). */
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const paper = readFileSync(new URL('../paper/paper.md', import.meta.url), 'utf8')
const verification = JSON.parse(readFileSync(new URL('../data/verification.json', import.meta.url), 'utf8'))
const csv = (name: string) => {
  const [head, ...rows] = readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8').trim().split('\n')
  const keys = head.split(',')
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])))
}
const f2 = (x: string | number) => Number(x).toFixed(2)
const has = (s: string) => assert.ok(paper.includes(s), `paper should contain "${s}"`)
const NAMES: Record<string, string> = { garden: 'Garden Party', pit: 'Viper Pit', sky: 'Skyline', blank: 'Bare Board' }
const RULE: Record<string, string> = { exact: 'exact', bounce: 'bounce', overshoot: 'pass' }

test('Table 1 matches data/best-die.csv', () => {
  const best = csv('best-die.csv')
  for (const id of Object.keys(NAMES)) for (const rule of Object.keys(RULE)) {
    const row = (n: number) => best.find((r) => r.board === id && r.rule === rule && r.players === String(n))!
    const cells = [2, 3, 4].map((n) => `D${row(n).best_die}, ${f2(row(n).best_mean_rounds)}`)
    has(`| ${NAMES[id]} | ${RULE[rule]} | ${cells.join(' | ')} | ${f2(row(2).d6_mean_rounds)} | ${f2(row(2).d100_mean_rounds)} |`)
  }
})

test('Table 2 matches data/bare-exact-scaling.csv', () => {
  const rows = csv('bare-exact-scaling.csv')
  has(`| Fastest die | ${rows.map((r) => `D${r.best_die}`).join(' | ')} |`)
  has(`| Expected rounds | ${rows.map((r) => f2(r.mean_rounds)).join(' | ')} |`)
  has(`| √(2mk) − 1 | ${rows.map((r) => f2(r.sqrt_2mN_minus_1)).join(' | ')} |`)
  for (const r of rows) assert.equal(Number(r.best_die), Math.floor(Number(r.sqrt_2mN_minus_1)), `N = ${r.players}`)
})

test('Table 3 matches data/strategist.csv', () => {
  const rows = csv('strategist.csv')
  for (const id of Object.keys(NAMES)) for (const rule of ['exact', 'bounce']) {
    const any = rows.find((r) => r.board === id && r.rule === rule && r.dice === 'any')!
    const tab = rows.find((r) => r.board === id && r.rule === rule && r.dice === 'dnd')!
    has(`| ${NAMES[id]} | ${rule} | ${f2(any.expected_rolls_from_start)} | ${f2(tab.expected_rolls_from_start)} | D${any.best_fixed_die}, ${f2(any.best_fixed_expected_rolls)} |`)
  }
})

test('Table 4 (D&D dice only) matches data/dnd-dice.csv', () => {
  const rows = csv('dnd-dice.csv')
  const dice = [2, 4, 6, 8, 12, 20, 100]
  for (const id of Object.keys(NAMES)) for (const rule of Object.keys(RULE)) {
    const row = (n: number) => rows.find((r) => r.board === id && r.rule === rule && r.players === String(n))!
    const bestVal = (n: number) => Math.min(...dice.map((d) => Number(row(n)[`d${d}_mean_rounds`])))
    const cells = [2, 3, 4].map((n) => `${row(n).best_dnd_die}, ${f2(bestVal(n))}`)
    const cost = bestVal(2) - Number(row(2).best_any_mean_rounds)
    has(`| ${NAMES[id]} | ${RULE[rule]} | ${cells.join(' | ')} | ${f2(cost)} |`)
    // The headline rule of Section 7.1: D20 for exact and bounce (except Skyline, two players), D100 for pass.
    for (const n of [2, 3, 4]) {
      const expected = rule === 'overshoot' ? 'D100' : id === 'sky' && n === 2 ? 'D12' : 'D20'
      assert.equal(row(n).best_dnd_die, expected, `${id} ${rule} ${n}p`)
    }
  }
})

test('verification figures quoted in Section 8 and elsewhere', () => {
  has(`${verification.monte_carlo_within_95pct_interval} simulated means`)
  has(`Over ${verification.monte_carlo_configurations} configurations`)
  has(`largest standardised error of ${verification.monte_carlo_largest_abs_z}`)
  const [mant, exp] = Number(verification.forward_iteration_vs_linear_solve_max_relative_difference).toExponential(1).split('e')
  has(`${mant} \\times 10^{${Number(exp)}}`)
  has(`${verification.lemma1_random_boards_where_d2_never_finishes} of ${verification.lemma1_random_boards_checked} random boards`)
  has(`$\\mathbb{E}_0[L_{100}] = ${verification.proposition5_gauntlet_pass_d100_expected_rolls}$`)
  has(`${f2(verification.proposition5a_one_ladder_pass_d3_expected_rolls)}`)
  has(`The D100 (${f2(verification.proposition5a_one_ladder_pass_d100_expected_rolls)})`)
  assert.equal(verification.theorem9_policy_is_die_equals_distance, true)
  for (const k of ['theorem2_seat_order_holds_everywhere', 'theorem4_pass_rule_bare_board_monotone', 'theorem8_bounds_hold_for_all_dice']) assert.equal(verification[k], true, k)
  const [m8, e8] = Math.abs(verification.theorem8b_renewal_error_d13).toExponential(1).split('e')
  has(`${m8} \\times 10^{${Number(e8)}}$ for D13`)
})

test('every result has an "In words" box with a status label, and the notation table exists', () => {
  const md = paper.replace(/\r\n/g, '\n')
  const labels = ['proved', 'proved for these cases', 'approximation (error shown)', 'numerical observation']
  const results = [...md.matchAll(/^\*\*(Lemma|Theorem|Proposition|Corollary|Observation) (\d+)\b[^\n]*/gm)]
  const names = results.map((r) => `${r[1]} ${r[2]}`)
  assert.deepEqual(names, ['Lemma 1', 'Theorem 1', 'Theorem 2', 'Theorem 3', 'Theorem 4', 'Proposition 5', 'Theorem 6', 'Corollary 6', 'Theorem 7', 'Theorem 8', 'Observation 1', 'Theorem 9'])
  for (const r of results) {
    const before = md.slice(0, r.index).trimEnd()
    const box = before.slice(before.lastIndexOf('\n\n') + 2)
    const block = before.slice(0, before.length - box.length).trimEnd()
    const quote = (block.slice(block.lastIndexOf('\n\n') + 2) + '\n\n' + box).split('\n\n').filter((p) => p.startsWith('>')).join('\n')
    assert.match(quote, /^> \*\*In words\.\*\*/m, `${r[1]} ${r[2]} needs an "In words" box`)
    const status = quote.match(/\*\*Status:\*\* ([^\n]*)/)
    assert.ok(status, `${r[1]} ${r[2]} needs a status`)
    assert.ok(labels.some((l) => status![1].replace(/\*/g, '').includes(l)), `${r[1]} ${r[2]}: unknown status "${status![1]}"`)
  }
  has('| Symbol | Meaning | Example |')
  // The old notation is gone: R/r for rounds, T for one token's time, S for survival, N for players.
  for (const old of ['$R$', '$T_n$', '$S(t)', '$N$', 'a_q', 'b_q']) assert.ok(!md.includes(old), `old notation ${old} is still in the paper`)
})

test('headline numbers in the text', () => {
  const results = csv('results.csv')
  const at = (board: string, rule: string, die: number, n: number) => results.find((r) => r.board === board && r.rule === rule && r.die === String(die) && r.players === String(n))!
  const pct = (x: string) => `${(Number(x) * 100).toFixed(1)}%`
  has(`seat 1 of 2 wins ${pct(at('garden', 'exact', 6, 2).seat1_win)}`)
  has(`it wins ${pct(at('garden', 'overshoot', 100, 2).seat1_win)}`)
  has(`need ${Math.round(Number(at('pit', 'exact', 2, 2).mean_rounds)).toLocaleString('en-US')} rounds`)
  has(`The familiar D6 takes ${Number(at('garden', 'exact', 6, 2).mean_rounds).toFixed(1)}, ${Number(at('garden', 'bounce', 6, 2).mean_rounds).toFixed(1)} and ${Number(at('garden', 'overshoot', 6, 2).mean_rounds).toFixed(1)} rounds`)
})
