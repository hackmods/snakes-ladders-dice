/**
 * paper/paper.md to HTML, shared by the PDF (scripts/build-paper.ts) and the website (scripts/build-site.ts):
 * KaTeX for the maths, the SVG figures inlined with their captions, and an id on every heading.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import katex from 'katex'
import MarkdownIt from 'markdown-it'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

export interface Heading {
  level: 2 | 3
  id: string
  text: string
}

export interface RenderedPaper {
  /** The paper's own title, from its first line. */
  title: string
  /** Everything after the title, as HTML. */
  body: string
  headings: Heading[]
  /** KaTeX's stylesheet with its fonts embedded, so the HTML needs no other files. */
  katexCss: string
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function renderPaper(): RenderedPaper {
  const md = readFileSync(join(root, 'paper', 'paper.md'), 'utf8').replace(/\r\n/g, '\n')
  const title = md.match(/^# (.+)$/m)![1].trim()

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
    return `<figure id="${slug(file.replace(/\.svg$/, ''))}">${svg}<figcaption>${alt}</figcaption></figure>`
  })
  // The notation table (first header cell "Symbol") gets a class so it can wrap its prose column.
  body = body.replace(/<table>(\s*<thead>\s*<tr>\s*<th>Symbol<\/th>)/, '<table class="notation">$1')
  if (/@@MATH|<img /.test(body)) throw new Error('unreplaced maths or image left in the HTML')

  // 3. Ids on headings, for links and the website's table of contents.
  const headings: Heading[] = []
  body = body.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, l: string, inner: string) => {
    const id = slug(inner)
    headings.push({ level: Number(l) as 2 | 3, id, text: inner.replace(/<[^>]+>/g, '') })
    return `<h${l} id="${id}">${inner}</h${l}>`
  })
  body = body.replace(/^<h1>[\s\S]*?<\/h1>\n?/, '')

  // 4. KaTeX styles with the fonts embedded.
  const katexDir = dirname(require.resolve('katex/package.json'))
  const katexCss = readFileSync(join(katexDir, 'dist', 'katex.min.css'), 'utf8').replace(/url\((fonts\/[^)]+\.woff2)\)\s*format\("woff2"\)(,[^;}]*)?/g, (_, f: string) => {
    const data = readFileSync(join(katexDir, 'dist', f)).toString('base64')
    return `url(data:font/woff2;base64,${data}) format("woff2")`
  })

  return { title, body, headings, katexCss }
}
