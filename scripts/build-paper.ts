/**
 * Builds paper/paper.pdf from paper/paper.md (rendered by scripts/render-paper.ts), printed by a locally
 * installed Chromium-family browser through playwright-core (Edge on Windows, Chrome elsewhere).
 *   node scripts/build-paper.ts            write paper/paper.pdf
 *   node scripts/build-paper.ts --html     also keep paper/paper.html (self-contained)
 * Set BROWSER_CHANNEL (msedge, chrome) or BROWSER_PATH to choose the browser.
 */
import { writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { renderPaper, root } from './render-paper.ts'

const { title, body, katexCss } = renderPaper()

const css = `
@page { size: A4; margin: 20mm 18mm 22mm; }
html { font-family: 'Charter', 'Georgia', 'Cambria', serif; font-size: 10.5pt; line-height: 1.5; color: #15171c; }
body { margin: 0; }
h1 { font-size: 19pt; line-height: 1.25; margin: 0 0 6pt; }
h2 { font-size: 13pt; margin: 18pt 0 6pt; break-after: avoid; }
h3 { font-size: 11pt; margin: 14pt 0 4pt; break-after: avoid; }
p, li { text-align: justify; hyphens: auto; }
a { color: #1a5fb4; text-decoration: none; }
code { font-family: 'Cascadia Mono', 'Consolas', monospace; font-size: 0.88em; background: #f2f3f5; padding: 0 2px; border-radius: 2px; }
table { border-collapse: collapse; margin: 8pt 0 12pt; font-size: 9pt; width: 100%; break-inside: avoid; }
th, td { border-bottom: 1px solid #d5d8de; padding: 3pt 5pt; text-align: left; }
th { border-bottom: 1.5px solid #8a909c; }
figure { margin: 10pt 0 14pt; break-inside: avoid; text-align: center; }
figure svg { max-width: 100%; height: auto; }
figcaption { font-size: 9pt; color: #464b55; margin-top: 4pt; text-align: left; }
.katex-display { margin: 8pt 0; overflow-x: auto; overflow-y: hidden; }
hr { border: 0; border-top: 1px solid #d5d8de; margin: 16pt 0; }
/* "In words" boxes before each result, and the notation table. */
blockquote { margin: 10pt 0 6pt; padding: 5pt 10pt; background: #f3f6fb; border-left: 3px solid #1a5fb4; border-radius: 2px; break-inside: avoid; font-size: 9.8pt; }
blockquote p { margin: 3pt 0; text-align: left; }
table.notation { break-inside: auto; }
figure svg { max-height: 135mm; width: auto; }
table.notation td:nth-child(2) { width: 58%; }
table.notation tr { break-inside: avoid; }
`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${katexCss}</style><style>${css}</style></head><body><h1>${title}</h1>${body}</body></html>`

if (process.argv.includes('--html')) writeFileSync(join(root, 'paper', 'paper.html'), html)

// Print.
const channel = process.env.BROWSER_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome')
const executablePath = process.env.BROWSER_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const browser = await chromium.launch(executablePath ? { executablePath } : { channel })
const page = await browser.newPage()
await page.setContent(html, { waitUntil: 'load' })
await page.evaluate('document.fonts.ready')
await page.pdf({
  path: join(root, 'paper', 'paper.pdf'),
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate: '<div style="font-size:8pt;width:100%;text-align:center;color:#6b7280;font-family:Georgia,serif"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  margin: { top: '20mm', bottom: '22mm', left: '18mm', right: '18mm' },
})
await browser.close()
process.stdout.write('wrote paper/paper.pdf\n')
