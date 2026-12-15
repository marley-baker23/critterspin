import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  CRAFT_COST, DUPE_MATERIALS, FIG, FIGURES, STARTER_TEAM, type Rarity,
} from '../data/figures.ts'

export type PackKind = 'standard' | 'premium'
export const PACKS: Record<PackKind, { name: string; cost: number; currency: 'coins' | 'gems'; odds: Record<Rarity, number>; blurb: string }> = {
  standard: { name: 'Standard Pack', cost: 100, currency: 'coins', blurb: '3 figures · mostly Common & Rare', odds: { common: 65, rare: 27, epic: 7, legendary: 1 } },
  premium: { name: 'Premium Pack', cost: 30, currency: 'gems', blurb: '3 figures · guaranteed Rare or better', odds: { common: 30, rare: 45, epic: 20, legendary: 5 } },
}

export interface PullResult { fid: string; dupe: boolean; materials: number }

function rollRarity(odds: Record<Rarity, number>, min?: Rarity): Rarity {
  const entries = (Object.entries(odds) as [Rarity, number][]).filter(([r]) => !min || r !== 'common' || min === 'common')
  const total = entries.reduce((a, [, w]) => a + w, 0)
  let x = Math.random() * total
  for (const [r, w] of entries) { if ((x -= w) < 0) return r }
  return entries[0][0]
}

interface Profile {
  coins: number; gems: number; materials: number
  owned: string[]; team: string[]
  wins: number; losses: number; packsOpened: number
  openPack: (k: PackKind) => PullResult[] | null
  craft: (fid: string) => boolean
  setTeam: (t: string[]) => void
  reward: (won: boolean) => { coins: number; gems: number; materials: number }
  reset: () => void
}

const initial = () => ({
  coins: 300, gems: 30, materials: 0, owned: [...STARTER_TEAM], team: [...STARTER_TEAM],
  wins: 0, losses: 0, packsOpened: 0,
})

export const useProfile = create<Profile>()(
  persist(
    (set, get) => ({
      ...initial(),
      openPack: (kind) => {
        const pack = PACKS[kind]
        const st = get()
        if (st[pack.currency] < pack.cost) return null
        const pulls: PullResult[] = []
        const owned = new Set(st.owned)
        let mats = 0
        for (let i = 0; i < 3; i++) {
          let r = rollRarity(pack.odds)
          if (kind === 'premium' && i === 2 && !pulls.some((p) => FIG[p.fid].rarity !== 'common') && r === 'common') r = 'rare'
          const pool = FIGURES.filter((f) => f.rarity === r)
          const fig = pool[Math.floor(Math.random() * pool.length)]
          const dupe = owned.has(fig.id)
          const gain = dupe ? DUPE_MATERIALS[fig.rarity] : 0
          owned.add(fig.id)
          mats += gain
          pulls.push({ fid: fig.id, dupe, materials: gain })
        }
        set({
          [pack.currency]: st[pack.currency] - pack.cost,
          owned: [...owned], materials: st.materials + mats, packsOpened: st.packsOpened + 1,
        } as Partial<Profile>)
        return pulls
      },
      craft: (fid) => {
        const st = get(); const fig = FIG[fid]
        if (!fig || st.owned.includes(fid) || st.materials < CRAFT_COST[fig.rarity]) return false
        set({ materials: st.materials - CRAFT_COST[fig.rarity], owned: [...st.owned, fid] })
        return true
      },
      setTeam: (team) => set({ team }),
      reward: (won) => {
        const r = won ? { coins: 120, gems: 3, materials: 15 } : { coins: 40, gems: 0, materials: 5 }
        const st = get()
        set({
          coins: st.coins + r.coins, gems: st.gems + r.gems, materials: st.materials + r.materials,
          wins: st.wins + (won ? 1 : 0), losses: st.losses + (won ? 0 : 1),
        })
        return r
      },
      reset: () => set(initial()),
    }),
    { name: 'critterspin-save' },
  ),
)
