/**
 * Dependency-free SVG figures for the paper (light background, print friendly).
 * Colours: categorical slots in fixed order; every series is also direct-labelled, so identity never rests on colour.
 */
import { squareXY } from './geometry.ts'
import type { Board } from './types.ts'

export const SERIES = ['#257de0', '#f47230', '#00a383', '#c98a00', '#6a4ce2', '#ec4647', '#008a17', '#ee7fac']
const INK = '#191919'
const INK2 = '#555b66'
const GRID = '#e6e8ec'
const FONT = `font-family="Inter, 'Segoe UI', Helvetica, Arial, sans-serif"`

export interface Line {
  label: string
  values: (number | null)[]
  color?: string
  dashed?: boolean
}

export interface ChartOpts {
  title: string
  subtitle?: string
  xs: number[]
  lines: Line[]
  xLabel: string
  yLabel: string
  log?: boolean
  width?: number
  height?: number
  xTicks?: number[]
  xFormat?: (v: number) => string
  yFormat?: (v: number) => string
  markers?: { line: number; x: number; label: string }[]
  band?: { lower: number[]; upper: number[]; label: string }
  yMin?: number
  yMax?: number
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function niceTicks(lo: number, hi: number, count = 5) {
  const raw = (hi - lo) / count
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const f = raw / mag
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag
  const out: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10))
  return out
}

function logTicks(lo: number, hi: number) {
  const out: number[] = []
  const a = Math.floor(Math.log10(lo))
  const b = Math.ceil(Math.log10(hi))
  const mults = b - a <= 2 ? [1, 2, 5] : b - a <= 4 ? [1, 3] : [1]
  for (let e = a; e <= b; e++) for (const m of mults) {
    const v = m * Math.pow(10, e)
    if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v)
  }
  return out
}

const fmtNum = (v: number) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : Number.isInteger(v) ? String(v) : String(+v.toPrecision(3)))

export function lineChart(o: ChartOpts): string {
  const W = o.width ?? 760
  const H = o.height ?? 420
  const m = { l: 64, r: 120, t: o.subtitle ? 62 : 44, b: 52 }
  const iw = W - m.l - m.r
  const ih = H - m.t - m.b
  let lo = Infinity
  let hi = -Infinity
  const take = (v: number | null) => {
    if (v === null || !Number.isFinite(v) || (o.log && v <= 0)) return
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  }
  o.lines.forEach((l) => l.values.forEach(take))
  o.band?.lower.forEach(take)
  o.band?.upper.forEach(take)
  if (o.yMin !== undefined) lo = o.yMin
  if (o.yMax !== undefined) hi = o.yMax
  let y0: number
  let y1: number
  let yTicks: number[]
  if (o.log) {
    y0 = Math.pow(10, Math.floor(Math.log10(lo)))
    y1 = Math.pow(10, Math.ceil(Math.log10(hi)))
    yTicks = logTicks(y0, y1)
  } else {
    yTicks = niceTicks(o.yMin ?? Math.min(0, lo), hi)
    y0 = o.yMin ?? Math.min(0, lo)
    y1 = Math.max(hi, yTicks[yTicks.length - 1])
  }
  const xMin = o.xs[0]
  const xMax = o.xs[o.xs.length - 1]
  const sx = (v: number) => m.l + ((v - xMin) / (xMax - xMin)) * iw
  const sy = (v: number) =>
    o.log
      ? m.t + ih - ((Math.log10(Math.max(v, y0)) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0))) * ih
      : m.t + ih - ((v - y0) / (y1 - y0)) * ih
  const xf = o.xFormat ?? fmtNum
  const yf = o.yFormat ?? fmtNum
  const out: string[] = []
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${FONT} role="img" aria-label="${esc(o.title)}">`)
  out.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`)
  out.push(`<text x="${m.l}" y="24" font-size="16" font-weight="700" fill="${INK}">${esc(o.title)}</text>`)
  if (o.subtitle) out.push(`<text x="${m.l}" y="44" font-size="12" fill="${INK2}">${esc(o.subtitle)}</text>`)
  for (const t of yTicks) {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${sy(t).toFixed(1)}" y2="${sy(t).toFixed(1)}" stroke="${GRID}"/>`)
    out.push(`<text x="${m.l - 8}" y="${(sy(t) + 4).toFixed(1)}" font-size="11" text-anchor="end" fill="${INK2}">${esc(yf(t))}</text>`)
  }
  for (const t of o.xTicks ?? niceTicks(xMin, xMax, 8)) {
    out.push(`<text x="${sx(t).toFixed(1)}" y="${m.t + ih + 18}" font-size="11" text-anchor="middle" fill="${INK2}">${esc(xf(t))}</text>`)
  }
  out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${m.t + ih}" y2="${m.t + ih}" stroke="#9aa0aa"/>`)
  out.push(`<text x="${m.l + iw / 2}" y="${H - 12}" font-size="12" text-anchor="middle" fill="${INK2}">${esc(o.xLabel)}</text>`)
  out.push(`<text x="16" y="${m.t + ih / 2}" font-size="12" text-anchor="middle" fill="${INK2}" transform="rotate(-90 16 ${m.t + ih / 2})">${esc(o.yLabel)}</text>`)

  if (o.band) {
    const up = o.xs.map((x, i) => `${sx(x).toFixed(1)},${sy(o.band!.upper[i]).toFixed(1)}`)
    const dn = o.xs.map((x, i) => `${sx(x).toFixed(1)},${sy(o.band!.lower[i]).toFixed(1)}`).reverse()
    out.push(`<polygon points="${[...up, ...dn].join(' ')}" fill="#257de0" fill-opacity="0.13"/>`)
  }

  const labels: { y: number; text: string; color: string }[] = []
  o.lines.forEach((l, i) => {
    const color = l.color ?? SERIES[i % SERIES.length]
    let d = ''
    let pen = false
    let last: { x: number; y: number } | null = null
    l.values.forEach((v, k) => {
      if (v === null || !Number.isFinite(v)) {
        pen = false
        return
      }
      const px = sx(o.xs[k])
      const py = sy(v)
      d += `${pen ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`
      pen = true
      last = { x: px, y: py }
    })
    out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${l.dashed ? ' stroke-dasharray="6 5"' : ''}/>`)
    if (last) labels.push({ y: (last as { y: number }).y, text: l.label, color })
  })
  labels.sort((a, b) => a.y - b.y)
  for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15
  for (const lb of labels) {
    out.push(`<line x1="${m.l + iw + 6}" x2="${m.l + iw + 18}" y1="${lb.y.toFixed(1)}" y2="${lb.y.toFixed(1)}" stroke="${lb.color}" stroke-width="3" stroke-linecap="round"/>`)
    out.push(`<text x="${m.l + iw + 22}" y="${(lb.y + 4).toFixed(1)}" font-size="12" font-weight="600" fill="${INK}">${esc(lb.text)}</text>`)
  }
  if (o.band?.label) {
    const k = Math.floor(o.xs.length * 0.62)
    out.push(`<text x="${sx(o.xs[k]).toFixed(1)}" y="${(sy(o.band.upper[k]) - 8).toFixed(1)}" font-size="11" fill="${INK2}">${esc(o.band.label)}</text>`)
  }
  // Marker labels sit below the dot, or move above / further out when they would overlap another label or dot.
  // Dots are drawn last so a label can never hide one.
  const dots = [...(o.markers ?? [])]
    .sort((p, q) => p.x - q.x)
    .map((mk) => ({ mk, v: o.lines[mk.line].values[o.xs.indexOf(mk.x)] }))
    .filter((d): d is { mk: (typeof d)['mk']; v: number } => d.v !== null && d.v !== undefined)
    .map(({ mk, v }) => ({ mk, cx: sx(mk.x), cy: sy(v), color: o.lines[mk.line].color ?? SERIES[mk.line % SERIES.length] }))
  const placed = dots.map((d) => ({ x0: d.cx - 7, x1: d.cx + 7, y0: d.cy - 7, y1: d.cy + 7 }))
  for (const { mk, cx, cy } of dots) {
    const w = mk.label.length * 7 + 4
    const free = (d: number) => !placed.some((r) => cx - w / 2 < r.x1 && cx + w / 2 > r.x0 && cy + d - 11 < r.y1 && cy + d + 3 > r.y0)
    const dy = [20, -11, 34, -25, 48].find(free) ?? 20
    placed.push({ x0: cx - w / 2, x1: cx + w / 2, y0: cy + dy - 11, y1: cy + dy + 3 })
    out.push(`<text x="${cx.toFixed(1)}" y="${(cy + dy).toFixed(1)}" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}" stroke="#ffffff" stroke-width="4" paint-order="stroke">${esc(mk.label)}</text>`)
  }
  for (const { cx, cy, color } of dots) out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="${color}" stroke="#ffffff" stroke-width="2"/>`)
  out.push('</svg>')
  return out.join('\n') + '\n'
}

const LIGHT_RAMP = ['#eef5fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']
function ramp(t: number) {
  const x = Math.min(1, Math.max(0, t)) * (LIGHT_RAMP.length - 1)
  return LIGHT_RAMP[Math.round(x)]
}

/** A board drawing; optional per-square label and shade (0..1) for heat maps. */
export function boardSvg(board: Board, opts: { title: string; label?: (sq: number) => string | undefined; shade?: (sq: number) => number | undefined; size?: number } = { title: '' }): string {
  const C = 60
  const S = 600
  const top = opts.title ? 34 : 0
  const out: string[] = []
  const px = opts.size ?? 520
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 ${-6 - top} ${S + 12} ${S + 12 + top}" width="${px}" height="${Math.round((px * (S + 12 + top)) / (S + 12))}" ${FONT} role="img" aria-label="${esc(opts.title || board.name)}">`)
  out.push(`<rect x="-6" y="${-6 - top}" width="${S + 12}" height="${S + 12 + top}" fill="#ffffff"/>`)
  if (opts.title) out.push(`<text x="0" y="-12" font-size="18" font-weight="700" fill="${INK}">${esc(opts.title)}</text>`)
  for (let sq = 1; sq <= 100; sq++) {
    const { x, y } = squareXY(sq)
    const shade = opts.shade?.(sq)
    const idx = sq - 1
    const row = Math.floor(idx / 10)
    const col = row % 2 === 0 ? idx % 10 : 9 - (idx % 10)
    const fill = sq === 100 ? '#f5c84c' : shade !== undefined ? ramp(shade) : (row + col) % 2 ? '#f4f5f7' : '#e9ebef'
    out.push(`<rect x="${x - C / 2 + 1}" y="${y - C / 2 + 1}" width="${C - 2}" height="${C - 2}" rx="6" fill="${fill}"/>`)
    const darkCell = shade !== undefined && shade > 0.55
    out.push(`<text x="${x - C / 2 + 5}" y="${y - C / 2 + 14}" font-size="11" fill="${darkCell ? '#ffffff' : '#6b7280'}">${sq}</text>`)
    const lab = opts.label?.(sq)
    if (lab) out.push(`<text x="${x}" y="${y + 10}" font-size="15" font-weight="700" text-anchor="middle" fill="${darkCell ? '#ffffff' : INK}">${esc(lab)}</text>`)
  }
  const op = opts.shade ? 0.55 : 1
  for (const [a, b] of Object.entries(board.jumps)) {
    const from = Number(a)
    const p = squareXY(from)
    const q = squareXY(b)
    const dx = q.x - p.x
    const dy = q.y - p.y
    const len = Math.hypot(dx, dy)
    const nx = -dy / len
    const ny = dx / len
    if (b > from) {
      const r = 8
      const ins = 8
      const ax = p.x + (dx / len) * ins
      const ay = p.y + (dy / len) * ins
      const bx = q.x - (dx / len) * ins
      const by = q.y - (dy / len) * ins
      out.push(`<g opacity="${op}" stroke="#b07d1a" stroke-width="3" stroke-linecap="round">`)
      out.push(`<line x1="${(ax + nx * r).toFixed(1)}" y1="${(ay + ny * r).toFixed(1)}" x2="${(bx + nx * r).toFixed(1)}" y2="${(by + ny * r).toFixed(1)}"/>`)
      out.push(`<line x1="${(ax - nx * r).toFixed(1)}" y1="${(ay - ny * r).toFixed(1)}" x2="${(bx - nx * r).toFixed(1)}" y2="${(by - ny * r).toFixed(1)}"/>`)
      const rungs = Math.max(2, Math.floor((len - 2 * ins) / 18))
      for (let i = 0; i < rungs; i++) {
        const t = (i + 0.5) / rungs
        const cx = ax + (bx - ax) * t
        const cy = ay + (by - ay) * t
        out.push(`<line x1="${(cx - nx * r).toFixed(1)}" y1="${(cy - ny * r).toFixed(1)}" x2="${(cx + nx * r).toFixed(1)}" y2="${(cy + ny * r).toFixed(1)}" stroke-width="2"/>`)
      }
      out.push('</g>')
    } else {
      const waves = Math.max(1, Math.round(len / 85))
      const amp = Math.min(14, 6 + len / 30)
      const pts: string[] = []
      for (let i = 0; i <= 28; i++) {
        const t = i / 28
        const w = amp * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.7) * Math.sin(t * Math.PI * 2 * waves)
        pts.push(`${(p.x + dx * t + nx * w).toFixed(1)},${(p.y + dy * t + ny * w).toFixed(1)}`)
      }
      out.push(`<g opacity="${op}"><polyline points="${pts.join(' ')}" fill="none" stroke="#7a1f45" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`)
      out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#d6407f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`)
      out.push(`<circle cx="${p.x}" cy="${p.y}" r="8" fill="#d6407f" stroke="#7a1f45" stroke-width="2"/></g>`)
    }
  }
  out.push('</svg>')
  return out.join('\n') + '\n'
}
