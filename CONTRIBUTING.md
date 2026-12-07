# Contributing

Corrections, new boards, new rules and new proofs are all welcome.

## Before you open a pull request

```sh
npm ci
npm run ci        # typecheck, tests and the reproducibility check
```

If your change affects any number, run `npm run reproduce` and commit the regenerated `data/` and `figures/` with it. `npm run check` fails when the committed outputs differ from a fresh run, and `tests/paper.test.ts` fails when the paper quotes a number the data no longer supports, so update `paper/paper.md` in the same change. Rebuild the PDF with `npm run paper` (needs Edge or Chrome).

## Reporting an error in the paper

Open an issue with the "Erratum" template. Say which statement is wrong and, if you can, give a counterexample: a board, rule and die. The fastest way to show a numerical problem is a failing test in `tests/`.

## Style

- TypeScript that runs directly on Node (erasable syntax only, `.ts` import paths).
- No runtime dependencies in `src/`.
- Exact computation first; simulation only as a check.
- Plain English in the paper; every claim backed by a proof or a test.
