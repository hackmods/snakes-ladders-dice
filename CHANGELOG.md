# Changelog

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
