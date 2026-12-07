# Which die ends Snakes and Ladders fastest?

Exact answers, with proofs, for every fair die from a **D2 to a D100**, **1 to 4 players** on four boards (up to 8 on the bare board) and the three common rules for the last square:

- **exact landing**: a roll that would pass 100 is lost;
- **bounce back**: the excess counts back down from 100;
- **pass to win**: reaching or passing 100 wins.

📄 **Paper:** [paper/paper.md](paper/paper.md) (renders on GitHub) · [paper/paper.pdf](paper/paper.pdf)
🎲 **Play with it:** [ladderlab.behind7proxies.com](https://ladderlab.behind7proxies.com), the interactive companion with an AI play-through.

![Expected rounds for every die on the Garden Party board, two players](figures/fig1-garden-rules.svg)

## The short answer

Rolling more is better **only if passing 100 counts**. Then the D100 wins on every board we studied, finishing a two-player game in about 2.25 rounds. If you must land exactly on 100, a big die gets you close fast, but from there only one face finishes, so every roll becomes a 1-in-*n* lottery ticket. The best die balances walking to the top against waiting there, and lands near **√(2mN) − 1 faces** for *N* players on an *m*-square board: D13 alone, D19 for two players, D23 for three, D27 for four.

| Garden Party, 2 players | Fastest die | Rounds | D6 | D100 |
|---|---|---|---|---|
| Exact landing | D21 | 19.38 | 28.76 | 50.25 |
| Bounce back | D27 | 22.91 | 41.29 | 50.25 |
| Pass to win | D100 | 2.25 | 23.99 | 2.25 |

### Only own a D&D set?

Filtered to D2, D4, D6, D8, D12, D20 and D100 ([data/dnd-dice.csv](data/dnd-dice.csv), paper Section 7.1): **roll the D20 for exact landing or bounce back, and the D100 for pass to win.** On the bare board the D20 is within 0.03 rounds of the best possible die for two players.

![The D&D dice on Garden Party, two players](figures/fig7-dnd-dice.svg)

## What is proved

| Result | Statement |
|---|---|
| Lemma 1 | A token finishes almost surely iff every square it can reach can still reach 100. With exact landing a D2 is trapped on 37 of 200 random boards. |
| Theorem 1 | Races between independent tokens reduce to products of single-token survival functions. |
| Theorem 2 | With identical dice, earlier seats never win less often. |
| Theorem 3 | Pass to win, bare board, *n* ≥ *m* − 1: E[*T*] = (1 + 1/*n*)^(*m*−1), tending to *e*. |
| Theorem 4 | Pass to win, bare board: bigger dice are never slower (a coupling proof). |
| Proposition 5 | With jumps that fails: on the "Gauntlet" board a D2 (3 rolls) beats a D100 (25.755). |
| Theorem 6 | Exact or bounce: no roll finishes with probability above 1/*n*; the D100 game is exactly geometric on **every** board (50.25 rounds for two players). |
| Theorem 7 | If no jump starts within reach of 100, *T* = τ + Geometric(1/*n*) and bounce back equals exact landing. |
| Theorem 8 | Bare board, exact: *n* + 2(*m* − *n*)/(*n* + 1) ≤ E[*T*] ≤ *n* + 2(*m* − 1)/(*n* + 1), and E[*T*] ≈ *n* + (6*m* − 4*n* − 2)/(3(*n* + 1)). The best die, D13, takes 26 − 1.9 × 10⁻⁷ rolls. |
| Theorem 9 | Free choice of die every roll (bare board, exact): roll the die equal to the distance left. Expected rolls H₁₀₀ + ½ ≈ 5.687, against 26 for the best fixed die. |

Every theorem is also checked numerically in [`tests/`](tests), together with an independent joint-chain computation and Monte Carlo simulation.

## Reproduce everything

Requires Node.js 22.18 or newer (TypeScript runs natively, no build step).

```sh
npm ci
npm test            # 27 tests: rules, every theorem, Monte Carlo, paper-vs-data consistency
npm run reproduce   # rewrites data/ and figures/ (about 15 seconds)
npm run check       # regenerates in memory and fails if any committed file differs
npm run typecheck
npm run paper       # rebuilds paper/paper.pdf (needs Edge or Chrome installed)
```

`npm run ci` runs typecheck, tests and the reproducibility check together.

## Layout

| Path | Contents |
|---|---|
| `src/` | The engine: rules, exact Markov chains with the geometric tail summed in closed form (`markov.ts`), races (`multi.ts`), policy iteration (`policy.ts`), simulation (`sim.ts`), closed forms (`theory.ts`), dependency-free SVG charts (`svg.ts`). |
| `scripts/reproduce.ts` | Produces every number, table and figure. |
| `scripts/build-paper.ts` | Markdown + KaTeX to PDF. |
| `data/` | `results.csv` (every board × rule × die × player count), `best-die.csv`, `dnd-dice.csv` (the D&D filter), `strategist.csv`, `bare-exact-bounds.csv`, `bare-exact-scaling.csv`, `monte-carlo.csv`, `verification.json`, `summary.json`, `boards.json`. |
| `figures/` | SVG figures used by the paper. |
| `paper/` | The paper in Markdown and PDF. |

## Cite

See [CITATION.cff](CITATION.cff), or GitHub's "Cite this repository" button.

## Licence

Code: [MIT](LICENSE). Paper, figures and data: [CC BY 4.0](LICENSE-CC-BY-4.0.md). The boards are original designs.
