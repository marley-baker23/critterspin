import { ADJ, ENTRY, GOAL, NODES } from '../game/board.ts'
import { attackTargets, figOf, getUnit, legalMoves, unitAt, winOdds } from '../game/engine.ts'
import { creatureArt } from '../data/art.ts'
import { useMatch } from '../store/matchStore.ts'

export function Board() {
  const { match: m, selected, select, clickNode, clickEnemy, setHover } = useMatch()
  if (!m) return null
  const mine = m.turn === 'player' && !m.winner && !m.battle
  const sel = selected ? getUnit(m, selected) : undefined
  const moves = mine && selected ? legalMoves(m, selected) : []
  const targets = mine && selected ? attackTargets(m, selected) : []
  const edges: [number, number][] = []
  ADJ.forEach((a, i) => a.forEach((j) => { if (i < j) edges.push([i, j]) }))

  return (
    <svg className="board" viewBox="-270 -60 540 720" role="img" aria-label="Game board">
      <defs><clipPath id="circ"><circle r="27" /></clipPath></defs>
      {edges.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} className="edge" />
      ))}
      {NODES.map((n) => {
        const u = unitAt(m, n.id)
        const isGoal = n.id === GOAL.player || n.id === GOAL.ai
        const isEntry = ENTRY.player.includes(n.id) || ENTRY.ai.includes(n.id)
        const canMove = moves.includes(n.id)
        const target = u && targets.some((t) => t.uid === u.uid)
        const odds = target && sel ? winOdds(figOf(sel), figOf(u!), { boost: m.armed === 'boost', double: m.armed === 'double' }) : null
        const click = () => {
          if (canMove) clickNode(n.id)
          else if (target) clickEnemy(u!.uid)
          else if (u && u.side === 'player' && mine) select(selected === u.uid ? null : u.uid)
        }
        return (
          <g key={n.id} transform={`translate(${n.x},${n.y})`} onClick={click}
            onMouseEnter={() => u && setHover(u.uid)} onMouseLeave={() => setHover(null)}
            className={`node ${canMove || target || (u && u.side === 'player' && mine) ? 'hot' : ''}`}>
            <circle r={isGoal ? 36 : 31} className={`slot ${isGoal ? (n.id === GOAL.player ? 'goal-p' : 'goal-a') : isEntry ? 'entry' : ''}`} />
            {isGoal && !u && <text className="goal-txt" y="5">{n.id === GOAL.player ? 'YOUR GOAL' : 'ENEMY GOAL'}</text>}
            {canMove && <circle r="31" className="ring move" />}
            {u && (
              <g>
                <circle r="29" className={`unit-bg ${u.side}`} />
                <image href={creatureArt(figOf(u))} x="-27" y="-27" width="54" height="54" clipPath="url(#circ)" />
                <circle r="29" className={`unit-ring ${u.side}`} />
                {u.shield && <text className="shield" x="16" y="-16">🛡️</text>}
              </g>
            )}
            {u && selected === u.uid && <circle r="34" className="ring selring" />}
            {target && <circle r="34" className="ring atk" />}
            {odds && (
              <g transform="translate(0,-42)">
                <rect x="-24" y="-11" width="48" height="19" rx="9" className="odds-bg" />
                <text className="odds-txt" y="3">{Math.round(odds.win * 100)}%</text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
