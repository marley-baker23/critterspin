import { create } from 'zustand'
import { FIGURES, rarityIndex } from '../data/figures.ts'
import { planTurn } from '../game/ai.ts'
import {
  attackTargets, cancelPlate, createMatch, endTurn, finishBattle, legalMoves, moveUnit,
  startBattle, usePlate, type Difficulty, type MatchState, type PlateId,
} from '../game/engine.ts'
import { useProfile } from './profileStore.ts'

export const BATTLE_MS = 4400
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function buildAiTeam(d: Difficulty): string[] {
  const pick = (min: number, max: number, n: number) => {
    const pool = FIGURES.filter((f) => rarityIndex(f.rarity) >= min && rarityIndex(f.rarity) <= max).sort(() => Math.random() - 0.5)
    return pool.slice(0, n).map((f) => f.id)
  }
  if (d === 'easy') return [...pick(0, 0, 4), ...pick(1, 1, 2)]
  if (d === 'normal') return [...pick(1, 1, 3), ...pick(2, 2, 2), ...pick(0, 0, 1)]
  return [...pick(2, 2, 3), ...pick(3, 3, 1), ...pick(1, 1, 2)]
}

export interface Rewards { coins: number; gems: number; materials: number }

interface MatchStore {
  match: MatchState | null
  selected: string | null
  hover: string | null
  rewards: Rewards | null
  aiThinking: boolean
  start: (d: Difficulty) => void
  quit: () => void
  select: (uid: string | null) => void
  setHover: (uid: string | null) => void
  clickNode: (node: number) => void
  clickEnemy: (uid: string) => void
  plate: (p: PlateId) => void
  end: () => void
}

let runId = 0

export const useMatch = create<MatchStore>((set, get) => {
  const apply = (m: MatchState) => {
    set({ match: m })
    if (m.winner && !get().rewards) {
      const won = m.winner === 'player'
      set({ rewards: useProfile.getState().reward(won) })
    }
  }

  const launchBattle = (m: MatchState, attUid: string, defUid: string, id: number) => {
    const next = startBattle(m, attUid, defUid)
    if (next === m) return false
    apply(next)
    setTimeout(() => {
      if (id !== runId) return
      const cur = get().match
      if (!cur?.battle) return
      apply(finishBattle(cur))
      const after = get().match!
      if (after.turn === 'player' && !after.winner && after.moved && after.attacked) setTimeout(() => id === runId && get().end(), 500)
    }, BATTLE_MS)
    return true
  }

  async function runAi(id: number) {
    set({ aiThinking: true })
    await sleep(700)
    if (id !== runId) return
    let m = get().match!
    const plan = planTurn(m, 'ai')
    m = clone(m)
    m.log.push({ turn: m.turnCount, side: 'ai', text: `AI thinking: ${plan.reason.join(', ')}.` })
    apply(m)
    if (plan.plate) { apply(usePlate(get().match!, plan.plate.id, plan.plate.uid)); await sleep(600); if (id !== runId) return }
    if (plan.move) {
      apply(moveUnit(get().match!, plan.move.uid, plan.move.node))
      await sleep(800); if (id !== runId) return
    }
    m = get().match!
    if (!m.winner && plan.attack && attackTargets(m, plan.attack.uid).some((e) => e.uid === plan.attack!.target)) {
      launchBattle(m, plan.attack.uid, plan.attack.target, id)
      await sleep(BATTLE_MS + 700); if (id !== runId) return
    }
    m = get().match!
    set({ aiThinking: false })
    if (!m.winner) apply(endTurn(m))
  }

  return {
    match: null, selected: null, hover: null, rewards: null, aiThinking: false,
    start: (d) => {
      runId++
      const team = useProfile.getState().team
      set({ match: createMatch(team, buildAiTeam(d), d), selected: null, hover: null, rewards: null, aiThinking: false })
    },
    quit: () => { runId++; set({ match: null, selected: null, rewards: null, aiThinking: false }) },
    select: (uid) => set({ selected: uid }),
    setHover: (uid) => set({ hover: uid }),
    clickNode: (node) => {
      const { match, selected } = get()
      if (!match || !selected || match.turn !== 'player') return
      if (!legalMoves(match, selected).includes(node)) return
      apply(moveUnit(match, selected, node))
      const m = get().match!
      if (!m.winner && m.attacked) setTimeout(() => get().end(), 500)
    },
    clickEnemy: (uid) => {
      const { match, selected } = get()
      if (!match || !selected || match.turn !== 'player') return
      launchBattle(match, selected, uid, runId)
    },
    plate: (p) => {
      const { match, selected } = get()
      if (!match || match.turn !== 'player') return
      if (match.armed === p) return apply(cancelPlate(match))
      apply(usePlate(match, p, selected ?? undefined))
    },
    end: () => {
      const { match } = get()
      if (!match || match.turn !== 'player' || match.battle || match.winner) return
      apply(endTurn(match))
      set({ selected: null })
      if (!get().match!.winner) void runAi(runId)
    },
  }
})

const clone = <T,>(x: T): T => structuredClone(x)
