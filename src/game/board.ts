// 28-node board. Row 0 is the AI's goal (top), row 7 is the player's goal (bottom).
export const ROWS = [1, 3, 4, 6, 6, 4, 3, 1]
export const GX = 84
export const GY = 88

export interface BNode { id: number; row: number; col: number; x: number; y: number }

export const NODES: BNode[] = []
ROWS.forEach((w, row) => {
  for (let col = 0; col < w; col++) {
    NODES.push({ id: NODES.length, row, col, x: (col - (w - 1) / 2) * GX, y: row * GY })
  }
})

export const ADJ: number[][] = NODES.map(() => [])
for (const a of NODES) {
  for (const b of NODES) {
    if (a.id === b.id) continue
    const dr = Math.abs(a.row - b.row)
    const dx = Math.abs(a.x - b.x) / GX
    const goalLink = (a.row === 0 || a.row === 7 || b.row === 0 || b.row === 7) && dr === 1
    if ((dr === 0 && dx <= 1.01) || (dr === 1 && dx <= 0.66) || goalLink) ADJ[a.id].push(b.id)
  }
}

export type Side = 'player' | 'ai'
export const opp = (s: Side): Side => (s === 'player' ? 'ai' : 'player')

const rowIds = (r: number) => NODES.filter((n) => n.row === r).map((n) => n.id)

/** The node a side must reach to win. */
export const GOAL: Record<Side, number> = { player: rowIds(0)[0], ai: rowIds(7)[0] }
/** Nodes adjacent to the goal a side is attacking. */
export const ENTRY: Record<Side, number[]> = { player: rowIds(1), ai: rowIds(6) }
/** Where a side's first three figures start. */
export const HOME: Record<Side, number[]> = { player: rowIds(6), ai: rowIds(1) }
/** Where benched figures may be deployed. */
export const DEPLOY: Record<Side, number[]> = {
  player: [...rowIds(6), ...rowIds(5)],
  ai: [...rowIds(1), ...rowIds(2)],
}

// BFS distances between all nodes
export const DIST: number[][] = NODES.map((s) => {
  const d = new Array(NODES.length).fill(Infinity)
  d[s.id] = 0
  const q = [s.id]
  while (q.length) {
    const c = q.shift()!
    for (const n of ADJ[c]) if (d[n] === Infinity) { d[n] = d[c] + 1; q.push(n) }
  }
  return d
})
