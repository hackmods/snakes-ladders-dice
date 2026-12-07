/**
 * Draws assets/social-preview.png (1280x640): the image GitHub, Slack, X and others show for the repository
 * and the paper's website. Numbers come from data/summary.json, the chart is figures/fig1-garden-rules.svg.
 *   node scripts/social-preview.ts      (needs Edge or Chrome; BROWSER_CHANNEL / BROWSER_PATH as for the PDF)
 * Upload the PNG once under GitHub > Settings > General > Social preview; the website uses it automatically.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { root } from './render-paper.ts'

const summary = JSON.parse(readFileSync(join(root, 'data', 'summary.json'), 'utf8'))
const logo = readFileSync(join(root, 'assets', 'logo.svg'), 'utf8').replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">')
const chart = readFileSync(join(root, 'figures', 'fig1-garden-rules.svg'), 'utf8').replace(/<\?xml[^>]*>/, '')
const g = summary.best.garden
const tile = (c: string, k: string, die: number, mean: number) =>
  `<div class="t" style="--c:${c}"><div class="k">${k}</div><div class="v">D${die}</div><div class="s"><b>${mean.toFixed(2)}</b> rounds</div></div>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0 }
body { width: 1280px; height: 640px; overflow: hidden; color: #eef0f4; font-family: "Segoe UI Variable Display", "Segoe UI", Inter, system-ui, sans-serif;
  background: radial-gradient(900px 520px at 0% -10%, rgb(51 140 237 / .2), transparent 60%), radial-gradient(700px 500px at 100% 0%, rgb(0 168 136 / .14), transparent 60%), #0b0d12 }
.wrap { display: grid; grid-template-columns: 1fr 560px; gap: 40px; height: 100%; padding: 52px 56px 56px }
.brand { display: flex; align-items: center; gap: 14px; font-size: 22px; font-weight: 700 }
.brand small { display: block; font-size: 15px; font-weight: 500; color: #a3a9b7 }
.kicker { margin-top: 30px; font-size: 15px; font-weight: 650; letter-spacing: .16em; text-transform: uppercase; color: #6f7686 }
h1 { margin-top: 10px; font-size: 50px; line-height: 1.04; letter-spacing: -.03em; font-weight: 800 }
h1 span { background: linear-gradient(90deg, #84b9f3, #00a888 55%, #f5c84c); -webkit-background-clip: text; color: transparent }
.sub { margin-top: 14px; font-size: 20px; color: #a3a9b7; line-height: 1.35 }
.tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 28px }
.t { border: 1px solid #262b37; border-radius: 16px; padding: 14px 16px; background: #12151c; position: relative; overflow: hidden }
.t::after { content: ""; position: absolute; right: -40px; top: -40px; width: 120px; height: 120px; border-radius: 50%; background: var(--c); opacity: .16; filter: blur(30px) }
.k { font-size: 15px; font-weight: 650; color: var(--c) } .v { font-size: 42px; font-weight: 800; letter-spacing: -.03em; line-height: 1.1 }
.s { font-size: 15px; color: #a3a9b7 } .s b { color: #eef0f4 }
.chart { align-self: center; background: #fff; border-radius: 22px; padding: 14px; box-shadow: 0 30px 80px rgb(0 0 0 / .45) }
.chart svg { display: block; width: 100%; height: auto }
.foot { position: absolute; left: 56px; right: 56px; bottom: 22px; display: flex; justify-content: space-between; font-size: 16px; color: #6f7686 }
.foot b { color: #a3a9b7; font-weight: 600 }
</style></head><body><div class="wrap"><div>
  <div class="brand">${logo}<div>Snakes &amp; Ladders dice<small>Open paper, code and data · Ryan Morris</small></div></div>
  <div class="kicker">Research paper · exact results with proofs</div>
  <h1>Which die ends Snakes &amp; Ladders <span>fastest?</span></h1>
  <p class="sub">Every fair die from D2 to D100, three end rules, 1 to 4 players. Garden Party board, 2 players:</p>
  <div class="tiles">${tile('#338ced', 'Exact landing', g.exact['2'].die, g.exact['2'].mean)}${tile('#e76624', 'Bounce back', g.bounce['2'].die, g.bounce['2'].mean)}${tile('#00a888', 'Pass to win', g.overshoot['2'].die, g.overshoot['2'].mean)}</div>
</div><div class="chart">${chart}</div></div>
<div class="foot"><b>github.com/hackmods/snakes-ladders-dice</b><span>ryanmorris.ca/snakes-ladders-dice</span></div>
</body></html>`

const channel = process.env.BROWSER_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome')
const executablePath = process.env.BROWSER_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const browser = await chromium.launch(executablePath ? { executablePath } : { channel })
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 })
await page.setContent(html)
await page.evaluate('document.fonts.ready')
writeFileSync(join(root, 'assets', 'social-preview.png'), await page.screenshot({ type: 'png' }))
await browser.close()
process.stdout.write('wrote assets/social-preview.png\n')
