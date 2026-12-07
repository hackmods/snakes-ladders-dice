# Changelog

## 1.2.0 (2026-12-06)

The paper is rewritten for a curious non-specialist. No result or number changes.

- New notation with one meaning per symbol and no letter used in both capital and lowercase for different things: one token's rolls are L, rounds G, the chance of still playing A(t), players k, a face f and the wait in the finishing zone W. A notation table (symbol, meaning, example) is in Section 2.1.
- An "In words" box before every lemma, theorem, proposition and observation, a toolbox (Section 2.2) with one line and a reference for each tool the proofs use, and an intuition sentence at each proof step that uses coupling, Wald's identity, the renewal theorem or the submartingale argument.
- A worked example by hand (Section 2.3): a 10-square board with a D2 and a D3, checked in exact fractions by tests/worked-example.test.ts. On that board the D4 is fastest, so the floor rule already fails.
- A status label on every result: proved, proved for these cases, approximation (error shown) or numerical observation. Theorem 8(b) now states its error at m = 100, and the best-die rule floor(sqrt(2mk) - 1) is Observation 1, a numerical observation for 1 to 8 players.
- Proofs re-derived by an independent check; see the pull request for what changed.
- Figures 3 and 4 use the new notation. A test checks that every result has its box and label.

## 1.1.0 (2026-12-06)

- Website for the paper at <https://ryanmorris.ca/snakes-ladders-dice/>, published by GitHub Pages on every push to `main`. It has the full paper with maths and figures, a table of contents, every data file as a download, a copyable citation, and share and search metadata (Open Graph, Google Scholar `citation_*` tags, and `ScholarlyArticle` and `Dataset` JSON-LD).
- A logo (shared with Ladder Lab) and a 1280×640 social preview image drawn from the data (`npm run social`).
- `scripts/render-paper.ts` renders the paper once for both the PDF and the website. The PDF is unchanged.
- README: links to the website and the interactive companion, badges, and BibTeX.

## 1.0.0 (2026-12-06)

First public release.

- Paper with Lemma 1, Theorems 1 to 9 and Proposition 5, in Markdown and PDF.
- A D&D dice filter (D2, D4, D6, D8, D12, D20, D100): data/dnd-dice.csv, Table 4 and Figure 8.
- Exact engine: single-token chains with the geometric tail summed in closed form, race decomposition, policy iteration for a die chosen every roll, and a Monte Carlo simulator.
- `scripts/reproduce.ts` produces every table, figure and data file; `npm run check` verifies the committed outputs reproduce byte for byte.
- 27 tests covering the rules, each theorem, simulation agreement and consistency between the paper and the data.
