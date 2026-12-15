import { rarityIndex } from '../data/figures.ts'
import { DIST, ENTRY, GOAL, HOME, ADJ, opp, type Side } from './board.ts'
import {
  attackTargets, boardUnits, figOf, getUnit, legalMoves, moveUnit, reachable,
  threats, unitAt, winOdds, type MatchState, type PlateId,
} from './engine.ts'

export interface Plan {
  plate?: { id: PlateId; uid?: string }
  move?: { uid: string; node: number }
  attack?: { uid: string; target: string }
  reason: string[]
}

const NOISE = { easy: 250, normal: 30, hard: 0 }

/**
 * Score-weighted heuristic opponent.
 *  +1000 reaching the goal, +500 blocking/removing a goal threat, +200 taking an entry point
 *  or setting up a surround, +50 for attacks above 60% win odds, plus small advance/safety terms.
 */
export function planTurn(s: MatchState, side: Side, rng: () => number = Math.random): Plan {
  const goal = GOAL[side]
  const noise = NOISE[s.difficulty]
  const usePlates = s.difficulty !== 'easy'
  const myUnits = boardUnits(s, side)

  // 1) instant win (optionally with Dash)
  for (const u of myUnits) {
    if (legalMoves(s, u.uid).includes(goal)) return { move: { uid: u.uid, node: goal }, reason: [`${figOf(u).name} can reach your goal (+1000)`] }
  }
  if (usePlates && s.plates[side].dash && !s.plateUsed) {
    for (const u of myUnits) {
      if (!s.moved && reachable(s, u.node!, figOf(u).mp + 2).includes(goal)) {
        return { plate: { id: 'dash', uid: u.uid }, move: { uid: u.uid, node: goal }, reason: [`Dash lets ${figOf(u).name} reach the goal (+1000)`] }
      }
    }
  }

  const threatsBefore = threats(s, side)
  type Cand = { move?: { uid: string; node: number }; score: number; reason: string[]; state: MatchState }
  const cands: Cand[] = [{ score: 0, reason: [], state: s }]
  for (const u of s.units.filter((x) => x.side === side && x.alive)) {
    for (const node of legalMoves(s, u.uid)) {
      const ns = moveUnit(s, u.uid, node)
      const reason: string[] = []
      let score = 0
      const before = u.node === null ? DIST[HOME[side][1]][goal] + 2 : DIST[u.node][goal]
      const adv = before - DIST[node][goal]
      score += adv * 15
      if (u.node === null) { score += boardUnits(s, side).length < 3 ? 40 : 10; reason.push(`deploys ${figOf(u).name}`) }
      if (ENTRY[side].includes(node)) { score += 200; reason.push(`takes an entry point next to the goal (+200)`) }
      // pincer / surround
      const foes = ADJ[node].map((n) => unitAt(ns, n)).filter((e) => e && e.side !== side)
      for (const e of foes) {
        const allies = ADJ[e!.node!].filter((n) => unitAt(ns, n)?.side === side).length
        if (allies >= 2) { score += 200; reason.push(`sets up a surround on ${figOf(e!).name} (+200)`); break }
      }
      // danger of ending next to a strong enemy
      const me = getUnit(ns, u.uid)!
      for (const e of foes) score -= 80 * winOdds(figOf(e!), figOf(me)).win
      // goal defence
      const reduced = threatsBefore.length - threats(ns, side).length
      if (reduced > 0) { score += 500 * reduced; reason.push('blocks a goal threat (+500)') }
      if (adv > 0 && !reason.length) reason.push(`advances ${figOf(u).name}`)
      cands.push({ move: { uid: u.uid, node }, score, reason, state: ns })
    }
  }

  let best: Plan & { score: number } = { score: -Infinity, reason: [] }
  for (const c of cands) {
    const attacks: ({ uid: string; target: string; v: number; reason: string; plate?: PlateId } | null)[] = [null]
    for (const a of boardUnits(c.state, side)) {
      for (const t of attackTargets(c.state, a.uid)) {
        const af = figOf(a), df = figOf(t)
        let odds = winOdds(af, df)
        let plate: PlateId | undefined
        if (usePlates && !s.plateUsed) {
          for (const p of ['boost', 'double'] as const) {
            if (!s.plates[side][p]) continue
            const o2 = winOdds(af, df, { [p]: true })
            if (o2.win - odds.win > 0.12 && odds.win < 0.75 && (!plate || o2.win > winOdds(af, df, { [plate]: true } as never).win)) plate = p
          }
          if (plate) odds = winOdds(af, df, { [plate]: true } as never)
        }
        let v = 120 * (odds.win - odds.lose) + (odds.win > 0.6 ? 50 : 0)
        v += 20 * rarityIndex(df.rarity) * odds.win - 20 * rarityIndex(af.rarity) * odds.lose
        if (threatsBefore.some((x) => x.uid === t.uid)) v += 500 * odds.win
        attacks.push({ uid: a.uid, target: t.uid, v, plate, reason: `${af.name} attacks ${df.name} at ${Math.round(odds.win * 100)}% win odds${plate ? ` using ${plate}` : ''}` })
      }
    }
    for (const a of attacks) {
      const total = c.score + (a ? a.v : 0) + (rng() * 2 - 1) * noise
      if (total > best.score) {
        const reason = [...c.reason]
        if (a) reason.push(a.reason)
        best = {
          score: total, reason: reason.length ? reason : ['holds position'],
          move: c.move, attack: a ? { uid: a.uid, target: a.target } : undefined,
          plate: a?.plate ? { id: a.plate } : undefined,
        }
      }
    }
  }
  // quiet use of Barrier for a key figure under pressure
  if (!best.plate && usePlates && !s.plateUsed && s.plates[side].barrier) {
    const hot = myUnits.find((u) => !u.shield && rarityIndex(figOf(u).rarity) >= 2 &&
      ADJ[u.node!].some((n) => unitAt(s, n)?.side === opp(side)))
    if (hot) best.plate = { id: 'barrier', uid: hot.uid }
  }
  const { score: _score, ...plan } = best
  return plan
}
