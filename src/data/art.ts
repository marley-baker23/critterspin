import type { FigureDef, PType } from './figures.ts'

// Original procedurally drawn creature art (SVG) — no third-party sprites.
const COLORS: Record<PType, [string, string]> = {
  normal: ['#b8a58a', '#efe4d0'], fire: ['#f2682c', '#ffd27a'], water: ['#3b82f6', '#bfe3ff'],
  grass: ['#4cae4f', '#d4f5b0'], electric: ['#f5c518', '#fff3b0'], ground: ['#a47148', '#e6cfa8'],
  flying: ['#7aa2f7', '#e0ebff'], psychic: ['#e0509a', '#ffd1e8'], ghost: ['#7c4dcc', '#d9c8ff'],
  fighting: ['#c0392b', '#f5c6bf'], ice: ['#5fd0e6', '#e3faff'], rock: ['#8a8378', '#d8d2c6'],
  poison: ['#a050c8', '#e8c9f5'], dragon: ['#4f56d6', '#c9ccff'],
}
const dark = '#1b1530'
const cache = new Map<string, string>()

export function creatureArt(fig: FigureDef): string {
  const hit = cache.get(fig.id)
  if (hit) return hit
  const [c1, belly] = COLORS[fig.types[0]]
  const c2 = fig.types[1] ? COLORS[fig.types[1]][0] : shade(c1, -28)
  const { shape, features: ft, eyes } = fig.art
  const [rx, ry] = shape === 'tall' ? [24, 33] : shape === 'wide' ? [35, 24] : [29, 28]
  const cx = 50, cy = 60
  const has = (x: string) => (ft as string[]).includes(x)
  const top = cy - ry
  let back = '', front = ''

  if (has('wings')) back += `<path d="M${cx - rx + 4} ${cy - 6} Q${cx - rx - 26} ${cy - 30} ${cx - rx - 8} ${cy + 8} Z" fill="${c2}"/><path d="M${cx + rx - 4} ${cy - 6} Q${cx + rx + 26} ${cy - 30} ${cx + rx + 8} ${cy + 8} Z" fill="${c2}"/>`
  if (has('tail')) back += `<path d="M${cx + rx - 6} ${cy + 8} Q${cx + rx + 26} ${cy + 4} ${cx + rx + 14} ${cy - 22} Q${cx + rx + 6} ${cy - 2} ${cx + rx - 8} ${cy - 4} Z" fill="${c2}"/>`
  if (has('spikes')) for (let i = -2; i <= 2; i++) back += `<path d="M${cx + i * 11 - 5} ${top + 6 + Math.abs(i) * 3} L${cx + i * 11} ${top - 9 + Math.abs(i) * 4} L${cx + i * 11 + 5} ${top + 6 + Math.abs(i) * 3} Z" fill="${c2}"/>`
  if (has('fin')) back += `<path d="M${cx - 7} ${top + 3} Q${cx} ${top - 20} ${cx + 12} ${top + 3} Z" fill="${c2}"/>`
  if (has('shell')) back += `<ellipse cx="${cx}" cy="${cy + 4}" rx="${rx + 6}" ry="${ry - 2}" fill="${shade(c2, -25)}"/>`
  if (has('flame')) back += `<path d="M${cx - 10} ${top + 4} Q${cx - 14} ${top - 14} ${cx} ${top - 22} Q${cx + 2} ${top - 8} ${cx + 12} ${top - 12} Q${cx + 14} ${top - 2} ${cx + 10} ${top + 4} Z" fill="#ff8a2a"/><path d="M${cx - 4} ${top + 3} Q${cx - 5} ${top - 6} ${cx + 1} ${top - 10} Q${cx + 4} ${top - 3} ${cx + 5} ${top + 3} Z" fill="#ffd84a"/>`
  if (has('ears')) front += `<path d="M${cx - rx + 6} ${top + 12} L${cx - rx + 2} ${top - 12} L${cx - 6} ${top + 2} Z" fill="${c1}"/><path d="M${cx + rx - 6} ${top + 12} L${cx + rx - 2} ${top - 12} L${cx + 6} ${top + 2} Z" fill="${c1}"/><path d="M${cx - rx + 7} ${top + 8} L${cx - rx + 5} ${top - 5} L${cx - 10} ${top + 3} Z" fill="${belly}"/><path d="M${cx + rx - 7} ${top + 8} L${cx + rx - 5} ${top - 5} L${cx + 10} ${top + 3} Z" fill="${belly}"/>`
  if (has('horns')) front += `<path d="M${cx - 14} ${top + 6} L${cx - 20} ${top - 16} L${cx - 5} ${top + 2} Z" fill="#f4ecd8" stroke="${dark}" stroke-width="1.5"/><path d="M${cx + 14} ${top + 6} L${cx + 20} ${top - 16} L${cx + 5} ${top + 2} Z" fill="#f4ecd8" stroke="${dark}" stroke-width="1.5"/>`
  if (has('antenna')) front += `<path d="M${cx} ${top + 2} Q${cx - 4} ${top - 14} ${cx + 8} ${top - 16}" stroke="${c2}" stroke-width="3" fill="none"/><circle cx="${cx + 8}" cy="${top - 16}" r="4.5" fill="${belly}" stroke="${c2}" stroke-width="2"/>`

  const ey = cy - ry * 0.18, ex = Math.min(rx * 0.42, 14)
  let face = ''
  const eye = (x: number, sign: number) => {
    if (eyes === 'sleepy') return `<path d="M${x - 5} ${ey} Q${x} ${ey + 5} ${x + 5} ${ey}" stroke="${dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    const brow = eyes === 'fierce' ? `<path d="M${x - 7} ${ey - 8 - sign * -0} L${x + 7} ${ey - 8 + sign * 5}" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>` : ''
    return `<circle cx="${x}" cy="${ey}" r="6" fill="#fff"/><circle cx="${x + sign * 0.8}" cy="${ey + 0.6}" r="3.2" fill="${dark}"/><circle cx="${x + 1.2}" cy="${ey - 1.4}" r="1.1" fill="#fff"/>${brow}`
  }
  face += eye(cx - ex, 1) + eye(cx + ex, -1).replace(/L(\S+) (\S+)"/, (_m, a, b) => `L${a} ${b}"`)
  face += `<path d="M${cx - 5} ${ey + 13} Q${cx} ${ey + (eyes === 'fierce' ? 14 : 18)} ${cx + 5} ${ey + 13}" stroke="${dark}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
  if (eyes === 'cute') face += `<circle cx="${cx - ex - 5}" cy="${ey + 9}" r="3" fill="#ff7a9a" opacity=".45"/><circle cx="${cx + ex + 5}" cy="${ey + 9}" r="3" fill="#ff7a9a" opacity=".45"/>`

  const feet = `<ellipse cx="${cx - rx * 0.45}" cy="${cy + ry - 1}" rx="9" ry="5" fill="${shade(c1, -20)}"/><ellipse cx="${cx + rx * 0.45}" cy="${cy + ry - 1}" rx="9" ry="5" fill="${shade(c1, -20)}"/>`
  const halo = fig.rarity === 'legendary'
    ? `<circle cx="50" cy="52" r="47" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="3 5"/><path d="M14 18 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z M86 20 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#fde68a"/>`
    : fig.rarity === 'epic' ? `<circle cx="50" cy="52" r="47" fill="none" stroke="#c084fc" stroke-width="2" opacity=".7"/>` : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${halo}${back}${feet}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c1}" stroke="${dark}" stroke-width="2.5"/><ellipse cx="${cx}" cy="${cy + ry * 0.35}" rx="${rx * 0.62}" ry="${ry * 0.5}" fill="${belly}" opacity=".85"/>${front}${face}</svg>`
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
  cache.set(fig.id, url)
  return url
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('')}`
}
