# Changelog

## 1.0.0 (2026-12-06)

First public release.

- Paper with Lemma 1, Theorems 1 to 9 and Proposition 5, in Markdown and PDF.
- A D&D dice filter (D2, D4, D6, D8, D12, D20, D100): data/dnd-dice.csv, Table 4 and Figure 8.
- Exact engine: single-token chains with the geometric tail summed in closed form, race decomposition, policy iteration for a die chosen every roll, and a Monte Carlo simulator.
- `scripts/reproduce.ts` produces every table, figure and data file; `npm run check` verifies the committed outputs reproduce byte for byte.
- 27 tests covering the rules, each theorem, simulation agreement and consistency between the paper and the data.
