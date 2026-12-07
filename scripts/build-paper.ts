/**
 * Builds paper/paper.pdf from paper/paper.md: KaTeX for the maths, the SVG figures inlined, printed by a
 * locally installed Chromium-family browser through playwright-core (Edge on Windows, Chrome elsewhere).
 *   node scripts/build-paper.ts            write paper/paper.pdf
 *   node scripts/build-paper.ts --html     also keep paper/paper.html (self-contained)
 * Set BROWSER_CHANNEL (msedge, chrome) or BROWSER_PATH to choose the browser.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import katex from 'katex'
import MarkdownIt from 'markdown-it'
import { chromium } from 'playwright-core'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const md = readFileSync(join(root, 'paper', 'paper.md'), 'utf8').replace(/\r\n/g, '\n')

// 1. Pull the maths out before markdown sees it, so underscores and backslashes survive.
const maths: string[] = []
const hold = (tex: string, display: boolean) => {
  maths.push(katex.renderToString(tex.trim(), { displayMode: display, throwOnError: true, strict: 'ignore', output: 'html' }))
  return `@@MATH${maths.length - 1}@@`
}
let src = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => `\n\n${hold(tex, true)}\n\n`)
src = src.replace(/(?<![\\$])\$([^$\n]+?)\$/g, (_, tex: string) => hold(tex, false))

// 2. Markdown to HTML, then put the maths back and inline the figures with their captions.
const mdit = new MarkdownIt({ html: false, linkify: true, typographer: false })
let body = mdit.render(src)
body = body.replace(/@@MATH(\d+)@@/g, (_, i: string) => maths[Number(i)])
body = body.replace(/<p><img src="\.\.\/figures\/([\w.-]+\.svg)" alt="([^"]*)"><\/p>/g, (_, file: string, alt: string) => {
  const svg = readFileSync(join(root, 'figures', file), 'utf8').replace(/<\?xml[^>]*>/, '')
  return `<figure>${svg}<figcaption>${alt}</figcaption></figure>`
})
if (/@@MATH|<img /.test(body)) throw new Error('unreplaced maths or image left in the HTML')

// 3. KaTeX styles with the fonts embedded, so the HTML is self-contained.
const katexDir = dirname(require.resolve('katex/package.json'))
const katexCss = readFileSync(join(katexDir, 'dist', 'katex.min.css'), 'utf8').replace(/url\((fonts\/[^)]+\.woff2)\)\s*format\("woff2"\)(,[^;}]*)?/g, (_, f: string) => {
  const data = readFileSync(join(katexDir, 'dist', f)).toString('base64')
  return `url(data:font/woff2;base64,${data}) format("woff2")`
})

const css = `
@page { size: A4; margin: 20mm 18mm 22mm; }
html { font-family: 'Charter', 'Georgia', 'Cambria', serif; font-size: 10.5pt; line-height: 1.5; color: #15171c; }
body { margin: 0; }
h1 { font-size: 19pt; line-height: 1.25; margin: 0 0 6pt; }
h2 { font-size: 13pt; margin: 18pt 0 6pt; break-after: avoid; }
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
`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Which Die Ends Snakes and Ladders Fastest?</title><style>${katexCss}</style><style>${css}</style></head><body>${body}</body></html>`

if (process.argv.includes('--html')) writeFileSync(join(root, 'paper', 'paper.html'), html)

// 4. Print.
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
