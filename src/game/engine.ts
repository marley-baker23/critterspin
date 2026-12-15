import { FIG, DISK_SLICES, typeMod, type FigureDef } from '../data/figures.ts'
import { ADJ, DEPLOY, GOAL, HOME, opp, type Side } from './board.ts'

export type PlateId = 'boost' | 'dash' | 'double' | 'barrier'
export type Difficulty = 'easy' | 'normal' | 'hard'

export const PLATES: Record<PlateId, { name: string; icon: string; desc: string }> = {
  boost: { name: 'Power Boost', icon: '⚡', desc: 'Your next attack this turn gets +30 power.' },
  dash: { name: 'Dash', icon: '💨', desc: 'Selected figure gets +2 MP on this turn’s move.' },
  double: { name: 'Double Spin', icon: '🎯', desc: 'Your next attack spins twice; the better result counts.' },
  barrier: { name: 'Barrier', icon: '🛡️', desc: 'Selected figure survives its next KO (once).' },
}
export const PLATE_IDS = Object.keys(PLATES) as PlateId[]

export interface Unit {
  uid: string
  fid: string
  side: Side
  node: number | null // null = on the bench
  alive: boolean
  shield: boolean
}

export interface Battle {
  attUid: string
  defUid: string
  attSpins: number[] // slice indices (2 when Double Spin)
  attIdx: number // slice that counts
  defIdx: number
  attPower: number
  defPower: number
  attMod: number
  defMod: number
  boost: number
  attTotal: number
  defTotal: number
  outcome: 'attacker' | 'defender' | 'tie'
  saved: string | null // uid saved by Barrier
}

export interface LogEntry { turn: number; side: Side | 'sys'; text: string }

export interface MatchState {
  units: Unit[]
  turn: Side
  turnCount: number
  moved: boolean
  attacked: boolean
  plateUsed: boolean
  plates: Record<Side, Record<PlateId, boolean>>
  armed: PlateId | null
  dashUid: string | null
  winner: Side | 'draw' | null
  winReason: string
  battle: Battle | null
  log: LogEntry[]
  difficulty: Difficulty
}

export const MAX_TURNS = 80
export const clone = <T,>(x: T): T => structuredClone(x)

export const figOf = (u: Unit): FigureDef => FIG[u.fid]
export const unitAt = (s: MatchState, node: number) => s.units.find((u) => u.alive && u.node === node)
export const getUnit = (s: MatchState, uid: string) => s.units.find((u) => u.uid === uid)
export const boardUnits = (s: MatchState, side?: Side) =>
  s.units.filter((u) => u.alive && u.node !== null && (!side || u.side === side))
export const benchUnits = (s: MatchState, side: Side) => s.units.filter((u) => u.alive && u.node === null && u.side === side)

const freshPlates = () => ({ boost: true, dash: true, double: true, barrier: true })

export function createMatch(playerTeam: string[], aiTeam: string[], difficulty: Difficulty): MatchState {
  const units: Unit[] = []
  const add = (side: Side, team: string[]) =>
    team.slice(0, 6).forEach((fid, i) =>
      units.push({ uid: `${side}-${i}`, fid, side, node: i < 3 ? HOME[side][i] : null, alive: true, shield: false }))
  add('player', playerTeam)
  add('ai', aiTeam)
  return {
    units, turn: 'player', turnCount: 1, moved: false, attacked: false, plateUsed: false,
    plates: { player: freshPlates(), ai: freshPlates() }, armed: null, dashUid: null,
    winner: null, winReason: '', battle: null, difficulty,
    log: [{ turn: 1, side: 'sys', text: 'Match start! Reach the enemy goal or knock out every enemy figure.' }],
  }
}

const say = (s: MatchState, side: Side | 'sys', text: string) => s.log.push({ turn: s.turnCount, side, text })

/** Nodes reachable from `start` within `mp` steps through empty nodes. */
export function reachable(s: MatchState, start: number, mp: number): number[] {
  const seen = new Map<number, number>([[start, 0]])
  const q = [start]
  while (q.length) {
    const c = q.shift()!
    const d = seen.get(c)!
    if (d >= mp) continue
    for (const n of ADJ[c]) {
      if (seen.has(n) || unitAt(s, n)) continue
      seen.set(n, d + 1)
      q.push(n)
    }
  }
  seen.delete(start)
  return [...seen.keys()]
}

export function legalMoves(s: MatchState, uid: string): number[] {
  const u = getUnit(s, uid)
  if (!u || !u.alive || s.winner || s.battle || u.side !== s.turn || s.moved) return []
  if (u.node === null) return DEPLOY[u.side].filter((n) => !unitAt(s, n))
  return reachable(s, u.node, figOf(u).mp + (s.dashUid === uid ? 2 : 0))
}

export function attackTargets(s: MatchState, uid: string): Unit[] {
  const u = getUnit(s, uid)
  if (!u || !u.alive || u.node === null || s.winner || s.battle || u.side !== s.turn || s.attacked) return []
  return ADJ[u.node].map((n) => unitAt(s, n)).filter((e): e is Unit => !!e && e.side !== u.side)
}

export function moveUnit(s: MatchState, uid: string, node: number): MatchState {
  if (!legalMoves(s, uid).includes(node)) return s
  const n = clone(s)
  const u = getUnit(n, uid)!
  const deploy = u.node === null
  u.node = node
  n.moved = true
  n.dashUid = null
  say(n, u.side, `${figOf(u).name} ${deploy ? 'deployed to the board' : 'moved'}.`)
  if (node === GOAL[u.side]) {
    n.winner = u.side
    n.winReason = `${figOf(u).name} reached the goal!`
    say(n, 'sys', n.winReason)
  }
  return n
}

// ---------- combat maths ----------
export function powerOf(fig: FigureDef, idx: number): number {
  let acc = 0
  for (const seg of fig.disk) {
    acc += seg.slices
    if (idx < acc) return seg.power
  }
  return fig.disk[fig.disk.length - 1].power
}

/** Probability mass over final power for a disk (power + mod + bonus, floored at 0). */
function pmf(fig: FigureDef, add: number, double: boolean): Map<number, number> {
  const base = [...fig.disk].sort((a, b) => a.power - b.power)
  const out = new Map<number, number>()
  let cdfPrev = 0
  for (const seg of base) {
    const cdf = cdfPrev + seg.slices / DISK_SLICES
    const p = double ? cdf * cdf - cdfPrev * cdfPrev : seg.slices / DISK_SLICES
    const v = Math.max(0, seg.power + add)
    out.set(v, (out.get(v) ?? 0) + p)
    cdfPrev = cdf
  }
  return out
}

export interface Odds { win: number; tie: number; lose: number }
/** Exact odds from the attacker's point of view. */
export function winOdds(att: FigureDef, def: FigureDef, opts: { boost?: boolean; double?: boolean } = {}): Odds {
  const a = pmf(att, typeMod(att, def) + (opts.boost ? 30 : 0), !!opts.double)
  const d = pmf(def, typeMod(def, att), false)
  let win = 0, tie = 0, lose = 0
  for (const [av, ap] of a) for (const [dv, dp] of d) {
    if (av > dv) win += ap * dp
    else if (av === dv) tie += ap * dp
    else lose += ap * dp
  }
  return { win, tie, lose }
}

export function startBattle(s: MatchState, attUid: string, defUid: string, rng: () => number = Math.random): MatchState {
  if (!attackTargets(s, attUid).some((e) => e.uid === defUid)) return s
  const n = clone(s)
  const att = getUnit(n, attUid)!, def = getUnit(n, defUid)!
  const af = figOf(att), df = figOf(def)
  const spins = [Math.floor(rng() * DISK_SLICES)]
  if (n.armed === 'double') spins.push(Math.floor(rng() * DISK_SLICES))
  const attIdx = spins.reduce((best, i) => (powerOf(af, i) > powerOf(af, best) ? i : best), spins[0])
  const defIdx = Math.floor(rng() * DISK_SLICES)
  const boost = n.armed === 'boost' ? 30 : 0
  const attPower = powerOf(af, attIdx), defPower = powerOf(df, defIdx)
  const attMod = typeMod(af, df), defMod = typeMod(df, af)
  const attTotal = Math.max(0, attPower + attMod + boost)
  const defTotal = Math.max(0, defPower + defMod)
  n.battle = {
    attUid, defUid, attSpins: spins, attIdx, defIdx, attPower, defPower, attMod, defMod, boost,
    attTotal, defTotal, saved: null,
    outcome: attTotal > defTotal ? 'attacker' : attTotal < defTotal ? 'defender' : 'tie',
  }
  n.attacked = true
  n.armed = null
  say(n, att.side, `${af.name} attacks ${df.name}!`)
  return n
}

export function finishBattle(s: MatchState): MatchState {
  if (!s.battle) return s
  const n = clone(s)
  const b = n.battle!
  const att = getUnit(n, b.attUid)!, def = getUnit(n, b.defUid)!
  const an = figOf(att).name, dn = figOf(def).name
  const detail = `${an} ${b.attTotal} vs ${dn} ${b.defTotal}`
  if (b.outcome === 'tie') say(n, 'sys', `${detail} — a tie, nobody is knocked out.`)
  else {
    const loser = b.outcome === 'attacker' ? def : att
    const winner = b.outcome === 'attacker' ? att : def
    if (loser.shield) {
      loser.shield = false
      b.saved = loser.uid
      say(n, 'sys', `${detail} — ${figOf(loser).name}'s Barrier absorbed the KO!`)
    } else {
      loser.alive = false
      loser.node = null
      say(n, 'sys', `${detail} — ${figOf(winner).name} wins, ${figOf(loser).name} is knocked out.`)
    }
  }
  n.battle = null
  for (const side of ['player', 'ai'] as Side[]) {
    if (!n.units.some((u) => u.side === side && u.alive)) {
      n.winner = opp(side)
      n.winReason = 'All enemy figures were knocked out!'
      say(n, 'sys', n.winReason)
    }
  }
  return n
}

export function usePlate(s: MatchState, plate: PlateId, uid?: string): MatchState {
  const side = s.turn
  if (s.winner || s.battle || s.plateUsed || !s.plates[side][plate]) return s
  const n = clone(s)
  if (plate === 'boost' || plate === 'double') {
    if (n.attacked) return s
    n.armed = plate
  } else {
    const u = uid ? getUnit(n, uid) : undefined
    if (!u || !u.alive || u.side !== side || u.node === null) return s
    if (plate === 'dash') { if (n.moved) return s; n.dashUid = uid! }
    else u.shield = true
  }
  n.plates[side][plate] = false
  n.plateUsed = true
  say(n, side, `${PLATES[plate].name} plate activated.`)
  return n
}

/** Take back an armed Boost / Double Spin before attacking. */
export function cancelPlate(s: MatchState): MatchState {
  if (!s.armed || s.battle) return s
  const n = clone(s)
  n.plates[n.turn][n.armed!] = true
  n.plateUsed = false
  n.armed = null
  return n
}

export function endTurn(s: MatchState): MatchState {
  if (s.winner || s.battle) return s
  const n = clone(s)
  n.turn = opp(n.turn)
  if (n.turn === 'player') n.turnCount++
  n.moved = n.attacked = n.plateUsed = false
  n.armed = null
  n.dashUid = null
  if (n.turnCount > MAX_TURNS) {
    const count = (side: Side) => n.units.filter((u) => u.side === side && u.alive).length
    n.winner = count('player') > count('ai') ? 'player' : count('player') < count('ai') ? 'ai' : 'draw'
    n.winReason = `Turn limit reached — decided by surviving figures (${count('player')} vs ${count('ai')}).`
    say(n, 'sys', n.winReason)
  }
  return n
}

/** Count enemy figures that could reach `side`'s goal on their next move. */
export function threats(s: MatchState, side: Side): Unit[] {
  return boardUnits(s, opp(side)).filter((u) => {
    return reachable(s, u.node!, figOf(u).mp).includes(GOAL[side])
  })
}
