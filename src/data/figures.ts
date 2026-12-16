export type PType =
  | 'normal' | 'fire' | 'water' | 'grass' | 'electric' | 'ground' | 'flying'
  | 'psychic' | 'ghost' | 'fighting' | 'ice' | 'rock' | 'poison' | 'dragon'
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'
export interface Segment { power: number; slices: number }
export interface FigureDef {
  id: string
  name: string
  types: PType[]
  rarity: Rarity
  mp: number
  disk: Segment[] // always sums to 96 slices
  art: Art
}

export const DISK_SLICES = 96

const T = {
  weakling: [[0, 30], [10, 30], [20, 18], [30, 12], [60, 6]],
  steady: [[10, 24], [20, 30], [30, 24], [40, 18]],
  balanced: [[0, 12], [10, 18], [20, 24], [30, 24], [40, 18]],
  solid: [[10, 12], [20, 24], [30, 30], [40, 18], [50, 12]],
  cannon: [[0, 24], [10, 12], [20, 12], [40, 18], [60, 18], [80, 12]],
  hammer: [[0, 12], [20, 18], [30, 18], [50, 24], [70, 24]],
  elite: [[10, 12], [30, 18], [40, 24], [60, 24], [80, 18]],
  legend: [[20, 12], [40, 18], [60, 24], [80, 24], [100, 18]],
} as const
type Tpl = keyof typeof T

const disk = (t: Tpl): Segment[] => T[t].map(([power, slices]) => ({ power, slices }))

export type Shape = 'round' | 'tall' | 'wide'
export type Feature = 'ears' | 'horns' | 'fin' | 'wings' | 'tail' | 'spikes' | 'flame' | 'antenna' | 'shell'
export type Eyes = 'cute' | 'fierce' | 'sleepy'
export interface Art { shape: Shape; features: Feature[]; eyes: Eyes }

const f = (
  name: string, types: PType[], rarity: Rarity, mp: number, tpl: Tpl,
  shape: Shape, features: Feature[], eyes: Eyes = 'cute',
): FigureDef => ({ id: name.toLowerCase(), name, types, rarity, mp, disk: disk(tpl), art: { shape, features, eyes } })

export const FIGURES: FigureDef[] = [
  // Common
  f('Pipwing', ['normal', 'flying'], 'common', 3, 'balanced', 'round', ['wings', 'tail']),
  f('Nibbit', ['normal'], 'common', 3, 'balanced', 'round', ['ears', 'tail']),
  f('Dusklet', ['poison', 'flying'], 'common', 3, 'balanced', 'round', ['wings', 'ears'], 'sleepy'),
  f('Pebblin', ['rock', 'ground'], 'common', 2, 'steady', 'wide', ['spikes'], 'sleepy'),
  f('Floppfin', ['water'], 'common', 2, 'weakling', 'wide', ['fin', 'tail'], 'sleepy'),
  f('Sproutle', ['grass', 'poison'], 'common', 2, 'steady', 'round', ['antenna']),
  f('Quackle', ['water'], 'common', 2, 'balanced', 'round', ['tail', 'antenna']),
  f('Moldig', ['ground'], 'common', 3, 'balanced', 'round', ['ears'], 'sleepy'),
  // Rare
  f('Zaptail', ['electric'], 'rare', 3, 'cannon', 'round', ['ears', 'tail', 'spikes']),
  f('Embercub', ['fire'], 'rare', 2, 'cannon', 'tall', ['flame', 'tail']),
  f('Dewturt', ['water'], 'rare', 2, 'solid', 'wide', ['shell', 'tail']),
  f('Mossaur', ['grass', 'poison'], 'rare', 2, 'solid', 'wide', ['spikes', 'tail']),
  f('Brawlit', ['fighting'], 'rare', 2, 'cannon', 'tall', ['ears', 'horns'], 'fierce'),
  f('Wispling', ['ghost', 'poison'], 'rare', 3, 'cannon', 'round', ['antenna', 'tail'], 'fierce'),
  f('Cinderpup', ['fire'], 'rare', 3, 'solid', 'round', ['ears', 'flame', 'tail']),
  f('Foxette', ['normal'], 'rare', 3, 'solid', 'tall', ['ears', 'tail']),
  // Epic
  f('Pyrodrake', ['fire', 'flying'], 'epic', 3, 'hammer', 'tall', ['wings', 'horns', 'flame', 'tail'], 'fierce'),
  f('Tidalord', ['water'], 'epic', 2, 'elite', 'wide', ['shell', 'fin', 'horns'], 'fierce'),
  f('Thornarch', ['grass', 'poison'], 'epic', 2, 'hammer', 'wide', ['spikes', 'horns', 'tail'], 'fierce'),
  f('Gloomgrin', ['ghost', 'poison'], 'epic', 3, 'hammer', 'round', ['ears', 'spikes', 'tail'], 'fierce'),
  f('Sagewink', ['psychic'], 'epic', 3, 'elite', 'tall', ['antenna', 'ears', 'tail'], 'sleepy'),
  f('Maelwyrm', ['water', 'flying'], 'epic', 3, 'hammer', 'tall', ['fin', 'wings', 'horns'], 'fierce'),
  f('Blazehound', ['fire'], 'epic', 4, 'hammer', 'wide', ['ears', 'flame', 'tail', 'spikes'], 'fierce'),
  // Legendary
  f('Astralis', ['psychic'], 'legendary', 4, 'legend', 'tall', ['horns', 'antenna', 'tail', 'wings'], 'fierce'),
  f('Mirage', ['psychic'], 'legendary', 3, 'legend', 'round', ['ears', 'tail', 'antenna']),
  f('Aerowyrm', ['dragon', 'flying'], 'legendary', 3, 'legend', 'tall', ['wings', 'horns', 'tail'], 'fierce'),
  f('Glacivane', ['ice', 'flying'], 'legendary', 3, 'legend', 'tall', ['wings', 'spikes', 'tail']),
  f('Thunderoc', ['electric', 'flying'], 'legendary', 3, 'legend', 'wide', ['wings', 'spikes', 'tail'], 'fierce'),
  f('Solarion', ['fire', 'flying'], 'legendary', 3, 'legend', 'tall', ['wings', 'flame', 'tail']),
]

export const FIG: Record<string, FigureDef> = Object.fromEntries(FIGURES.map((x) => [x.id, x]))

export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary']
export const rarityIndex = (r: Rarity) => RARITY_ORDER.indexOf(r)

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#9ca3af', rare: '#38bdf8', epic: '#c084fc', legendary: '#fbbf24',
}

export const STARTER_TEAM = ['embercub', 'dewturt', 'mossaur', 'pipwing', 'nibbit', 'pebblin']

export const ALL_TYPES = ['normal', 'fire', 'water', 'grass', 'electric', 'ground', 'flying', 'psychic', 'ghost', 'fighting', 'ice', 'rock', 'poison', 'dragon'] as const satisfies readonly PType[]

// ---- type advantages (small chart) ----
export const BEATS: Record<PType, PType[]> = {
  normal: [], fire: ['grass', 'ice'], water: ['fire', 'ground', 'rock'],
  grass: ['water', 'ground', 'rock'], electric: ['water', 'flying'],
  ground: ['electric', 'fire', 'rock', 'poison'], flying: ['grass', 'fighting'],
  psychic: ['fighting', 'poison'], ghost: ['psychic', 'ghost'],
  fighting: ['normal', 'rock', 'ice'], ice: ['grass', 'flying', 'ground', 'dragon'],
  rock: ['fire', 'flying', 'ice'], poison: ['grass'], dragon: ['dragon'],
}
const beats = (a: FigureDef, b: FigureDef) => a.types.some((t) => b.types.some((u) => BEATS[t].includes(u)))
/** Power modifier of `a` when fighting `b`: +20 if a is strong against b, -20 if b is strong against a. */
export const typeMod = (a: FigureDef, b: FigureDef) => (beats(a, b) ? 20 : 0) - (beats(b, a) ? 20 : 0)

// ---- economy ----
export const DUPE_MATERIALS: Record<Rarity, number> = { common: 10, rare: 25, epic: 60, legendary: 150 }
export const CRAFT_COST: Record<Rarity, number> = { common: 50, rare: 120, epic: 300, legendary: 700 }
