/**
 * Builds the paper's website into _site/ for GitHub Pages: the paper as a readable web page (maths, figures,
 * table of contents), plus the PDF, the data and the figures as downloads, and full share and search metadata.
 *   node scripts/build-site.ts      (no browser needed; CI runs it on every push to main)
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderPaper, root } from './render-paper.ts'

export const SITE_URL = 'https://ryanmorris.ca/snakes-ladders-dice/'
const REPO = 'https://github.com/hackmods/snakes-ladders-dice'
const LAB = 'https://ladderlab.behind7proxies.com'
const OUT = join(root, '_site')

const { title, body, headings, katexCss } = renderPaper()
const summary = JSON.parse(readFileSync(join(root, 'data', 'summary.json'), 'utf8'))
const verify = JSON.parse(readFileSync(join(root, 'data', 'verification.json'), 'utf8'))
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version as string

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const f2 = (v: number) => v.toFixed(2)
const best2 = summary.best.garden
const strat = summary.strategist['garden|exact|any']

const DESCRIPTION =
  'Which fair die, from a D2 to a D100, finishes Snakes and Ladders fastest? Exact Markov-chain answers with proofs for three end rules and 1 to 4 players: a D21 for exact landing, a D27 for bounce back and a D100 for pass to win.'

const DATA_FILES: [string, string][] = [
  ['results.csv', 'Every board, rule, die and player count'],
  ['best-die.csv', 'The fastest die for each case'],
  ['dnd-dice.csv', 'The D&D dice only: D2, D4, D6, D8, D12, D20, D100'],
  ['strategist.csv', 'Choosing a new die before every roll'],
  ['bare-exact-bounds.csv', 'Theorem 8 bounds against exact values'],
  ['bare-exact-scaling.csv', 'The best die as the board grows'],
  ['monte-carlo.csv', 'Simulated games against the exact answers'],
  ['boards.json', 'The four boards'],
  ['summary.json', 'Headline numbers'],
  ['verification.json', 'Every numerical check'],
]

const CITE_TEXT = `Morris, R. (2026). ${title}. ${REPO}`
const BIBTEX = `@misc{morris2026snakes,
  author       = {Morris, Ryan},
  title        = {${title}},
  year         = {2026},
  version      = {${version}},
  howpublished = {\\url{${REPO}}},
  note         = {Paper, code and data}
}`

// Results shown as cards above the paper: the rule in plain words, the answer, and the D6 for scale. Every number is read from data/.
const cards = [
  { tone: 'exact', k: 'Exact landing', r: 'You must land on 100 exactly. Roll too high and you stay put.', v: `D${best2.exact['2'].die}`, s: `${f2(best2.exact['2'].mean)} rounds on average, against ${f2(summary.garden_d6_2p.exact)} with a D6` },
  { tone: 'bounce', k: 'Bounce back', r: 'Roll too high and you count back down from 100.', v: `D${best2.bounce['2'].die}`, s: `${f2(best2.bounce['2'].mean)} rounds on average, against ${f2(summary.garden_d6_2p.bounce)} with a D6` },
  { tone: 'pass', k: 'Pass to win', r: 'Reaching or passing 100 wins.', v: `D${best2.overshoot['2'].die}`, s: `${f2(best2.overshoot['2'].mean)} rounds on average, against ${f2(summary.garden_d6_2p.overshoot)} with a D6` },
  { tone: 'gold', k: 'A new die every roll', r: 'Alone, exact landing, free to pick any die before each roll.', v: `${f2(strat.value)}`, s: `rolls on average, against ${f2(strat.best_fixed)} with the best single die (D${strat.best_fixed_die})` },
]

// Heading text comes from markdown-it with tags stripped, so it is already HTML-escaped: no esc() here.
const toc = headings
  // Top-level sections, plus the subsections a reader jumps back to: the notation table, the worked example, D&D dice.
  .filter((h) => h.level === 2 || /^(2\.[13]|7\.1) /.test(h.text))
  .map((h) => `<li class="l${h.level}"><a href="#${h.id}">${h.text}</a></li>`)
  .join('')

// The byline and links before the Abstract repeat the page header, so the web page starts at the Abstract.
// Tables scroll sideways on phones instead of squashing.
const paperBody = body.replace(/^[\s\S]*?(?=<h2)/, '').replace(/<table([^>]*)>/g, '<div class="table-wrap"><table$1>').replace(/<\/table>/g, '</table></div>')

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ScholarlyArticle',
      '@id': `${SITE_URL}#paper`,
      headline: title,
      name: title,
      description: DESCRIPTION,
      url: SITE_URL,
      mainEntityOfPage: SITE_URL,
      image: `${SITE_URL}social-preview.png`,
      datePublished: '2026-12',
      inLanguage: 'en',
      author: { '@type': 'Person', name: 'Ryan Morris', url: 'https://ryanmorris.ca' },
      license: 'https://creativecommons.org/licenses/by/4.0/',
      isAccessibleForFree: true,
      keywords: 'Snakes and Ladders, Markov chains, absorbing Markov chains, dice, probability, stopping times, Wald identity, renewal theory, dynamic programming',
      encoding: { '@type': 'MediaObject', contentUrl: `${SITE_URL}paper.pdf`, encodingFormat: 'application/pdf' },
      isBasedOn: { '@id': `${SITE_URL}#data` },
      citation: [
        'Althoen, King and Schilling (1993). How long is a game of Snakes and Ladders?',
        'Kemeny and Snell (1960). Finite Markov Chains.',
        'Wald (1944). On cumulative sums of random variables.',
      ],
      subjectOf: { '@type': 'WebApplication', name: 'Ladder Lab', url: LAB },
    },
    {
      '@type': 'Dataset',
      '@id': `${SITE_URL}#data`,
      name: 'Snakes and Ladders: exact game lengths for every die from D2 to D100',
      description:
        'Exact expected game lengths, winning chances and best dice for four Snakes and Ladders boards, every fair die from D2 to D100, three end rules and 1 to 4 players, with Monte Carlo checks.',
      url: `${SITE_URL}#downloads`,
      sameAs: `${REPO}/tree/main/data`,
      license: 'https://creativecommons.org/licenses/by/4.0/',
      creator: { '@type': 'Person', name: 'Ryan Morris', url: 'https://ryanmorris.ca' },
      isAccessibleForFree: true,
      keywords: ['Snakes and Ladders', 'dice', 'Markov chain', 'board games'],
      distribution: DATA_FILES.map(([f]) => ({
        '@type': 'DataDownload',
        encodingFormat: f.endsWith('.csv') ? 'text/csv' : 'application/json',
        contentUrl: `${SITE_URL}data/${f}`,
      })),
    },
  ],
}

const css = `
:root { --bg: #0b0d12; --panel: #12151c; --line: #262b37; --line2: #333a49; --ink: #eef0f4; --ink2: #a3a9b7; --ink3: #6f7686;
  --exact: #338ced; --bounce: #e76624; --pass: #00a888; --gold: #f5c84c; --paper: #fbfbf9; --text: #15171c; --link: #1a5fb4; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 72px; -webkit-text-size-adjust: 100%; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
body { margin: 0; color: var(--ink); font: 16px/1.55 "InterVariable", Inter, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  background: radial-gradient(1200px 600px at 10% -10%, rgb(51 140 237 / .12), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgb(0 168 136 / .08), transparent 60%), var(--bg); min-height: 100vh; }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--exact); outline-offset: 2px; border-radius: 6px; }
.skip { position: absolute; left: -999px; top: 8px; background: var(--ink); color: var(--bg); padding: 8px 12px; border-radius: 8px; z-index: 50; }
.skip:focus { left: 8px; }
/* Full width at every size: the side columns and the type grow with the window instead of a fixed cap. */
.shell { padding: 0 clamp(12px, 2vw, 40px); }

header.top { position: sticky; top: 0; z-index: 20; background: rgb(11 13 18 / .82); backdrop-filter: blur(14px); border-bottom: 1px solid rgb(38 43 55 / .7); }
header.top .shell { display: flex; align-items: center; gap: 10px 18px; flex-wrap: wrap; padding-top: 10px; padding-bottom: 10px; }
.brand { display: flex; align-items: center; gap: 10px; text-decoration: none; font-weight: 700; letter-spacing: -.01em; margin-right: auto; }
.brand img { width: 34px; height: 34px; }
.brand small { display: block; font-weight: 500; font-size: 11.5px; color: var(--ink3); letter-spacing: 0; }
nav.links { display: flex; gap: 4px; flex-wrap: wrap; }
nav.links a { text-decoration: none; font-size: 14px; color: var(--ink2); padding: 6px 10px; border-radius: 10px; }
nav.links a:hover { color: var(--ink); background: #181c25; }

.hero { padding: clamp(24px, 4vw, 48px) 0 clamp(20px, 3vw, 32px); }
.kicker { font-size: 12px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink3); }
.hero h1 { margin: 10px 0 0; font-size: clamp(28px, 3.6vw, 76px); line-height: 1.06; letter-spacing: -.03em; max-width: 20ch; text-wrap: balance; }
.hero h1 span { background: linear-gradient(90deg, #84b9f3, #00a888 55%, #f5c84c); -webkit-background-clip: text; background-clip: text; color: transparent; }
.subtitle { margin: 10px 0 0; font-size: clamp(17px, 1.6vw, 24px); font-weight: 600; color: var(--ink); letter-spacing: -.01em; }
.byline { margin-top: 10px; color: var(--ink2); }
.lede { margin-top: 10px; color: var(--ink2); max-width: 90ch; font-size: clamp(16px, .5vw + 10px, 20px); text-wrap: pretty; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.btn { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; font-weight: 600; font-size: 14.5px; padding: 9px 14px; border-radius: 12px;
  border: 1px solid var(--line); background: #181c25; color: var(--ink); }
.btn:hover { border-color: var(--line2); }
.btn.primary { background: var(--ink); color: var(--bg); border-color: var(--ink); }
.hero-grid { display: grid; gap: clamp(20px, 3vw, 56px); align-items: center; }
.hero-fig { display: none; }
@media (min-width: 1100px) { .hero-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 44%); } .hero-fig { display: block; } }
.hero-fig { background: #fff; border-radius: 18px; padding: clamp(8px, .8vw, 16px); box-shadow: 0 24px 70px rgb(0 0 0 / .4); transition: transform .2s; }
.hero-fig:hover { transform: translateY(-2px); }
.hero-fig img { display: block; width: 100%; height: auto; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 26px; }
.card { position: relative; overflow: hidden; border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px 16px;
  background: linear-gradient(180deg, rgb(255 255 255 / .025), transparent 40%), var(--panel); }
.card::after { content: ""; position: absolute; right: -40px; top: -40px; width: 140px; height: 140px; border-radius: 50%; background: var(--c); opacity: .14; filter: blur(36px); }
.card .k { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--c); }
.card .k::before { content: ""; width: 9px; height: 9px; border-radius: 50%; background: var(--c); }
.card .v { margin-top: 6px; font-size: 40px; font-weight: 800; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.card .r { margin-top: 4px; font-size: 13px; color: var(--ink2); min-height: 2.6em; }
.card .s { font-size: 13px; color: var(--ink2); }
.exact { --c: var(--exact); } .bounce { --c: var(--bounce); } .pass { --c: var(--pass); } .gold { --c: var(--gold); }

.layout { display: grid; gap: 22px; grid-template-columns: minmax(0, 1fr); padding-bottom: 40px; }
@media (min-width: 1100px) { .layout { grid-template-columns: 14.5rem minmax(0, 1fr); } }
@media (min-width: 1440px) { .layout { grid-template-columns: 15rem minmax(0, 1fr) 19rem; } }
@media (min-width: 1760px) { .layout { grid-template-columns: clamp(17rem, 13vw, 24rem) minmax(0, 1fr) clamp(23rem, 18vw, 32rem); gap: clamp(28px, 1.6vw, 44px); } }
/* On very wide screens the paper sheet keeps growing; its text holds a readable line length and figures and tables use the full sheet. */
@media (min-width: 1900px) { .paper > :is(p, ul, ol, h2, h3, blockquote, .katex-display) { max-width: 74ch; margin-inline: auto; } }
.toc, .aside { font-size: 14px; }
@media (min-width: 1100px) { .toc nav, .aside-inner { position: sticky; top: 76px; max-height: calc(100vh - 92px); overflow: auto; } }
.toc details { border: 1px solid var(--line); border-radius: 14px; background: var(--panel); padding: 10px 14px; }
.toc summary { cursor: pointer; font-weight: 600; color: var(--ink2); }
@media (min-width: 1100px) { .toc details { border: 0; background: none; padding: 0; } .toc summary { display: none; } }
.toc ol { list-style: none; margin: 8px 0 0; padding: 0; }
.toc li a { display: block; text-decoration: none; color: var(--ink2); padding: 5px 10px; border-left: 2px solid var(--line); line-height: 1.35; }
.toc li.l3 a { padding-left: 22px; font-size: 13px; }
.toc li a:hover { color: var(--ink); }
.toc li a.on { color: var(--ink); border-left-color: var(--gold); background: linear-gradient(90deg, rgb(245 200 76 / .08), transparent); }

.paper { background: var(--paper); color: var(--text); border-radius: 20px; padding: clamp(20px, 4.5vw, 56px); box-shadow: 0 20px 60px rgb(0 0 0 / .35);
  font-family: Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif; font-size: clamp(16px, 0.5vw + 10.5px, 23px); line-height: 1.62; min-width: 0; }
.paper > :first-child { margin-top: 0; }
.paper h2 { font-family: "InterVariable", Inter, "Segoe UI", system-ui, sans-serif; letter-spacing: -.015em; font-size: 1.32em; line-height: 1.25; margin: 2em 0 .5em; }
.paper h3 { font-family: "InterVariable", Inter, "Segoe UI", system-ui, sans-serif; font-size: 1.08em; margin: 1.6em 0 .4em; }
.paper p, .paper li { text-wrap: pretty; }
.paper a { color: var(--link); text-underline-offset: 2px; text-decoration-thickness: 1px; }
.paper code { font-family: "Cascadia Mono", Consolas, ui-monospace, monospace; font-size: .86em; background: #eef0f3; padding: 1px 4px; border-radius: 4px; }
.paper hr { border: 0; border-top: 1px solid #dcdfe4; margin: 2em 0; }
.table-wrap { overflow-x: auto; margin: 1em 0 1.4em; border: 1px solid #e3e5ea; border-radius: 12px; }
.paper table { border-collapse: collapse; width: 100%; font-size: .84em; font-family: "InterVariable", Inter, "Segoe UI", system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.paper th, .paper td { padding: 7px 10px; border-bottom: 1px solid #e3e5ea; text-align: left; white-space: nowrap; }
.paper th { background: #f1f2f4; font-weight: 650; }
.paper tr:last-child td { border-bottom: 0; }
/* The notation table has a prose column, so it wraps instead of scrolling. */
.paper table.notation td { white-space: normal; vertical-align: top; }
.paper table.notation td:first-child { white-space: nowrap; }
.paper table.notation td:nth-child(2) { min-width: 9em; }
.paper table.notation :is(td, th) { padding-inline: 8px; }
/* "In words" boxes before each result. */
.paper blockquote { margin: 1.4em 0 .8em; padding: .7em 1.1em; background: #eef3fb; border-left: 4px solid var(--link); border-radius: 0 12px 12px 0; font-size: .94em; }
.paper blockquote p { margin: .35em 0; }
.paper figure { margin: 1.6em 0; }
.paper figure svg { display: block; width: 100%; height: auto; border: 1px solid #e3e5ea; border-radius: 12px; }
.paper figcaption { margin-top: .6em; font-size: .86em; color: #4b515c; }
.katex { font-size: 1.06em; } .katex-display { overflow-x: auto; overflow-y: hidden; padding: 4px 0; }

.aside-inner { display: grid; gap: 14px; }
@media (min-width: 1100px) and (max-width: 1439.98px) { .aside { grid-column: 2; } .aside-inner { position: static; max-height: none; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); } }
@media (max-width: 1099.98px) { .aside-inner { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); } }
.box { border: 1px solid var(--line); border-radius: 16px; background: var(--panel); padding: 14px 16px; }
.box h2 { margin: 0 0 8px; font-size: 13px; letter-spacing: .14em; text-transform: uppercase; color: var(--ink3); }
.box ul { list-style: none; margin: 0; padding: 0; }
.box li + li { margin-top: 7px; }
.box a { color: var(--ink); text-decoration-color: var(--line2); text-underline-offset: 3px; }
.box a:hover { text-decoration-color: var(--ink2); }
.box .d { display: block; color: var(--ink3); font-size: 12.5px; }
.box pre { margin: 8px 0 0; white-space: pre-wrap; word-break: break-word; font: 12px/1.45 "Cascadia Mono", Consolas, ui-monospace, monospace; color: var(--ink2);
  background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px; }
.copy { margin-top: 8px; font: inherit; font-size: 13px; font-weight: 600; color: var(--ink); background: #181c25; border: 1px solid var(--line); border-radius: 10px; padding: 6px 10px; cursor: pointer; }
.copy:hover { border-color: var(--line2); }
.checks li { display: flex; justify-content: space-between; gap: 12px; color: var(--ink2); }
.checks b { color: var(--ink); font-variant-numeric: tabular-nums; font-weight: 650; }

footer.foot { border-top: 1px solid var(--line); color: var(--ink3); font-size: 13px; }
footer.foot .shell { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; padding-top: 18px; padding-bottom: 22px; }
footer.foot a { color: var(--ink2); }
@media print { header.top, .toc, .aside, .actions, footer.foot { display: none; } body { background: #fff; } .paper { box-shadow: none; padding: 0; } }
`

const js = `
const links = [...document.querySelectorAll('.toc a')];
const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
const io = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { links.forEach((a) => a.classList.remove('on')); byId.get(e.target.id)?.classList.add('on'); }
}, { rootMargin: '-80px 0px -70% 0px' });
document.querySelectorAll('.paper h2[id], .paper h3[id]').forEach((h) => byId.has(h.id) && io.observe(h));
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent); const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1600); } catch {}
}));
if (matchMedia('(max-width: 1099.98px)').matches) document.querySelectorAll('.toc a').forEach((a) => a.addEventListener('click', () => a.closest('details').open = false));
`

// The hero splits the title: the question as the headline, the rest as a subtitle.
const [question, rest] = title.split(/(?<=\?) /)
const titleHtml = esc(question).replace('Fastest?', '<span>fastest?</span>').replace(/^Which Die Ends Snakes and Ladders/, 'Which die ends Snakes &amp; Ladders')
const heroFig = `<img src="figures/fig1-garden-rules.svg" alt="" width="760" height="420">`
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} · Ryan Morris</title>
<meta name="description" content="${esc(DESCRIPTION)}">
<link rel="canonical" href="${SITE_URL}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="author" content="Ryan Morris">
<meta name="theme-color" content="#0b0d12">
<meta name="color-scheme" content="dark">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="alternate" type="application/pdf" href="paper.pdf" title="PDF">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Ryan Morris">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(DESCRIPTION)}">
<meta property="og:image" content="${SITE_URL}social-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="The paper's title with its headline results: D21 for exact landing, D27 for bounce back, D100 for pass to win, beside a chart of game length for every die.">
<meta property="article:author" content="Ryan Morris">
<meta property="article:published_time" content="2026-12-06">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(DESCRIPTION)}">
<meta name="twitter:image" content="${SITE_URL}social-preview.png">
<meta name="citation_title" content="${esc(title)}">
<meta name="citation_author" content="Morris, Ryan">
<meta name="citation_publication_date" content="2026/12/06">
<meta name="citation_pdf_url" content="${SITE_URL}paper.pdf">
<meta name="citation_abstract_html_url" content="${SITE_URL}">
<meta name="citation_language" content="en">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
<style>${katexCss}</style>
<style>${css}</style>
</head>
<body>
<a class="skip" href="#paper">Skip to the paper</a>
<header class="top"><div class="shell">
  <a class="brand" href="./"><img src="favicon.svg" alt="" width="34" height="34"><span>Snakes &amp; Ladders dice<small>Research paper · Ryan Morris</small></span></a>
  <nav class="links" aria-label="Paper">
    <a href="paper.pdf">PDF</a><a href="#downloads">Data</a><a href="#cite">Cite</a><a href="${LAB}">Ladder Lab</a><a href="${REPO}">GitHub</a>
  </nav>
</div></header>

<main>
<section class="hero"><div class="shell">
  <div class="hero-grid">
    <div>
      <div class="kicker">Research paper · December 2026 · Version ${esc(version)}</div>
      <h1>${titleHtml}</h1>
      <p class="subtitle">${esc(rest ?? '')}</p>
      <div class="byline">Ryan Morris · open paper, code and data (CC BY 4.0 and MIT)</div>
      <p class="lede">Which die should you roll to finish a game of Snakes &amp; Ladders fastest? This paper works it out exactly, with proofs, for every fair die from a D2 (a coin flip) to a D100, for 1 to 4 players and for the three usual rules about reaching square 100. The answers below are for the Garden Party board with 2 players.</p>
      <div class="actions">
        <a class="btn primary" href="paper.pdf">Read the PDF</a>
        <a class="btn" href="${LAB}">Try it in Ladder Lab</a>
        <a class="btn" href="#downloads">Download the data</a>
        <a class="btn" href="${REPO}">Code on GitHub</a>
      </div>
    </div>
    <a class="hero-fig" href="#fig1-garden-rules" aria-label="Figure 1: average game length for every die. Go to the figure in the paper">${heroFig}</a>
  </div>
  <div class="cards">${cards.map((c) => `<div class="card ${c.tone}"><div class="k">${c.k}</div><div class="r">${c.r}</div><div class="v">${c.v}</div><div class="s">${c.s}</div></div>`).join('')}</div>
</div></section>

<div class="shell layout">
  <aside class="toc" aria-label="Contents"><nav><details open><summary>Contents</summary><ol>${toc}</ol></details></nav></aside>
  <article class="paper" id="paper">${paperBody}</article>
  <aside class="aside" aria-label="Downloads and citation"><div class="aside-inner">
    <section class="box" id="downloads"><h2>Downloads</h2><ul>
      <li><a href="paper.pdf">paper.pdf</a><span class="d">The paper, A4</span></li>
      ${DATA_FILES.map(([f, d]) => `<li><a href="data/${f}">${f}</a><span class="d">${esc(d)}</span></li>`).join('\n      ')}
      <li><a href="${REPO}/tree/main/figures">Figures (SVG)</a><span class="d">Every chart in the paper</span></li>
    </ul></section>
    <section class="box" id="cite"><h2>Cite</h2>
      <div id="cite-text" style="color:var(--ink2);font-size:13.5px">${esc(CITE_TEXT)}</div>
      <button class="copy" type="button" data-copy="cite-text">Copy citation</button>
      <pre id="bibtex">${esc(BIBTEX)}</pre>
      <button class="copy" type="button" data-copy="bibtex">Copy BibTeX</button>
    </section>
    <section class="box"><h2>How it was checked</h2><ul class="checks">
      <li>Two exact methods differ by at most<b>${verify.forward_iteration_vs_linear_solve_max_relative_difference.toExponential(1)}</b></li>
      <li>Simulations inside their 95% range<b>${verify.monte_carlo_within_95pct_interval} of ${verify.monte_carlo_configurations}</b></li>
      <li>Largest simulation miss (z-score)<b>${verify.monte_carlo_largest_abs_z}</b></li>
      <li>Theorem 9 formula against the solver<b>${verify.theorem9_value_max_abs_difference.toExponential(1)}</b></li>
    </ul><p style="margin:10px 0 0;color:var(--ink3);font-size:12.5px">Every number on this page is rebuilt from the code by <code>npm run reproduce</code>, and CI fails if any committed file changes.</p></section>
  </div></aside>
</div>
</main>

<footer class="foot"><div class="shell">
  <span>Paper, figures and data: CC BY 4.0. Code: MIT. The boards are original designs.</span>
  <span><a href="${REPO}">Source on GitHub</a> · <a href="${LAB}">Ladder Lab</a> · <a href="https://ryanmorris.ca">Made by Ryan Morris</a></span>
</div></footer>
<script>${js}</script>
</body>
</html>
`

// Text that was escaped twice shows up on the page as "&amp;" or "&lt;" (the 7.1 contents entry once read "D&amp;D").
const doubled = html.match(/&amp;(?:amp|lt|gt|quot|#\d+);/)
if (doubled) throw new Error(`double-escaped text in index.html near: ${html.slice(Math.max(0, doubled.index! - 60), doubled.index! + 20)}`)

// Write the site.
rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'data'), { recursive: true })
writeFileSync(join(OUT, 'index.html'), html)
writeFileSync(join(OUT, '.nojekyll'), '')
copyFileSync(join(root, 'paper', 'paper.pdf'), join(OUT, 'paper.pdf'))
for (const [f] of DATA_FILES) copyFileSync(join(root, 'data', f), join(OUT, 'data', f))
cpSync(join(root, 'figures'), join(OUT, 'figures'), { recursive: true })
copyFileSync(join(root, 'assets', 'logo.svg'), join(OUT, 'favicon.svg'))
for (const f of ['social-preview.png', 'apple-touch-icon.png']) if (existsSync(join(root, 'assets', f))) copyFileSync(join(root, 'assets', f), join(OUT, f))
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`)
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}</loc><lastmod>2026-12-06</lastmod></url>\n  <url><loc>${SITE_URL}paper.pdf</loc><lastmod>2026-12-06</lastmod></url>\n</urlset>\n`,
)
writeFileSync(
  join(OUT, '404.html'),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not found</title><meta name="robots" content="noindex"><link rel="icon" href="/snakes-ladders-dice/favicon.svg"></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d12;color:#eef0f4;font:16px system-ui,sans-serif"><main style="text-align:center;padding:24px"><h1 style="margin:0 0 8px">Snakes! Back to square one.</h1><p style="color:#a3a9b7">That page isn't here. <a style="color:#84b9f3" href="${SITE_URL}">Go to the paper</a>.</p></main></body></html>`,
)
process.stdout.write(`wrote _site/ (${(html.length / 1024).toFixed(0)} KB index.html, ${headings.length} headings)\n`)
