import { useEffect, useRef, useState } from 'react'
import { FIG, RARITY_COLOR } from '../data/figures.ts'
import { benchUnits, figOf, getUnit, PLATE_IDS, PLATES, winOdds, type Unit } from '../game/engine.ts'
import { opp } from '../game/board.ts'
import { useMatch } from '../store/matchStore.ts'
import { Board } from './Board.tsx'
import { Sprite } from './FigureCard.tsx'
import { TypeLegend } from './TypeLegend.tsx'
import { Wheel } from './Wheel.tsx'

function Roster({ side }: { side: 'player' | 'ai' }) {
  const { match: m, selected, select } = useMatch()
  if (!m) return null
  const canPick = side === 'player' && m.turn === 'player' && !m.winner && !m.battle
  return (
    <div className={`roster ${side}`}>
      <span className="roster-label">{side === 'player' ? 'You' : 'AI'}</span>
      {m.units.filter((u) => u.side === side).map((u) => {
        const f = figOf(u)
        const state = !u.alive ? 'KO' : u.node === null ? 'Bench' : 'Board'
        return (
          <button key={u.uid} disabled={!canPick || state !== 'Bench'} onClick={() => select(selected === u.uid ? null : u.uid)}
            className={`chip ${state.toLowerCase()} ${selected === u.uid ? 'sel' : ''}`} style={{ ['--rc' as string]: RARITY_COLOR[f.rarity] }}
            title={`${f.name} — ${state}${state === 'Bench' && canPick ? ' (click to deploy)' : ''}`}>
            <Sprite fig={f} size={40} />
            <small>{state}</small>
          </button>
        )
      })}
    </div>
  )
}

function Plates() {
  const { match: m, selected, plate } = useMatch()
  if (!m) return null
  const mine = m.turn === 'player' && !m.winner && !m.battle
  const sel = selected ? getUnit(m, selected) : undefined
  return (
    <div className="plates">
      {PLATE_IDS.map((p) => {
        const avail = m.plates.player[p]
        const armed = m.armed === p
        let ok = mine && avail && !m.plateUsed
        if (p === 'boost' || p === 'double') ok = ok && !m.attacked
        if (p === 'dash') ok = ok && !m.moved && !!sel && sel.node !== null
        if (p === 'barrier') ok = ok && !!sel && sel.node !== null
        return (
          <button key={p} className={`plate ${armed ? 'armed' : ''} ${!avail && !armed ? 'spent' : ''}`}
            disabled={!(ok || armed) || !mine} onClick={() => plate(p)} title={PLATES[p].desc}>
            <span>{PLATES[p].icon}</span><b>{PLATES[p].name}</b>
            <small>{armed ? 'Armed — click to undo' : avail ? PLATES[p].desc : 'Used'}</small>
          </button>
        )
      })}
    </div>
  )
}

function Hint() {
  const { match: m, selected, aiThinking } = useMatch()
  if (!m) return null
  const sel = selected ? getUnit(m, selected) : undefined
  let t = 'Select one of your figures on the board (or a benched one to deploy).'
  if (m.winner) t = 'Match over.'
  else if (m.turn === 'ai') t = aiThinking ? 'AI is thinking…' : 'AI turn'
  else if (sel) {
    t = `${figOf(sel).name} selected. `
    t += m.moved ? 'Already moved this turn. ' : sel.node === null ? 'Pick a green node to deploy. ' : `Move up to ${figOf(sel).mp + (m.dashUid === sel.uid ? 2 : 0)} steps (green nodes). `
    t += m.attacked ? '' : 'Red-ringed enemies can be attacked — % is your win chance.'
  } else if (m.moved && m.attacked) t = 'Turn complete.'
  return <p className="hint">{t}</p>
}

function Log() {
  const m = useMatch((s) => s.match)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight }) }, [m?.log.length])
  if (!m) return null
  return (
    <div className="log" ref={ref}>
      {m.log.map((l, i) => <p key={i} className={`l-${l.side}`}><em>T{l.turn}</em> {l.text}</p>)}
    </div>
  )
}

function BattleOverlay() {
  const b = useMatch((s) => s.match?.battle)
  const m = useMatch((s) => s.match)
  const [phase, setPhase] = useState<'spin' | 'result'>('spin')
  useEffect(() => { setPhase('spin'); const t = setTimeout(() => setPhase('result'), 2600); return () => clearTimeout(t) }, [b?.attUid, b?.defUid, m?.turnCount, m?.turn])
  if (!m || !b) return null
  const att = getUnit(m, b.attUid)!, def = getUnit(m, b.defUid)!
  const af = FIG[att.fid], df = FIG[def.fid]
  const side = (u: Unit, f: typeof af, idx: number, power: number, mod: number, boost: number, total: number, win: boolean) => (
    <div className={`bside ${u.side} ${phase === 'result' ? (win ? 'won' : b.outcome === 'tie' ? '' : 'lost') : ''}`}>
      <h3>{f.name}</h3>
      <Sprite fig={f} size={72} />
      <Wheel fig={f} idx={idx} size={180} />
      <div className="bnum">{phase === 'result' ? <>
        <b>{total}</b>
        <small>{power}{mod ? ` ${mod > 0 ? '+' : '−'}${Math.abs(mod)} type` : ''}{boost ? ` +${boost} boost` : ''}</small>
      </> : <small>spinning…</small>}</div>
    </div>
  )
  return (
    <div className="overlay">
      <div className="battle">
        <h2>⚔️ Duel!</h2>
        <div className="bwheels">
          {side(att, af, b.attIdx, b.attPower, b.attMod, b.boost, b.attTotal, b.outcome === 'attacker')}
          <div className="vs">VS</div>
          {side(def, df, b.defIdx, b.defPower, b.defMod, 0, b.defTotal, b.outcome === 'defender')}
        </div>
        {b.attSpins.length > 1 && <p className="bnote">Double Spin: best of {b.attSpins.map((i) => i).length} spins counts.</p>}
        <p className="bresult">
          {phase === 'spin' ? 'Higher total wins — the loser is knocked out.' :
            b.outcome === 'tie' ? 'Tie — both figures survive.' :
              `${FIG[(b.outcome === 'attacker' ? att : def).fid].name} wins!`}
        </p>
      </div>
    </div>
  )
}

function EndOverlay({ onExit }: { onExit: () => void }) {
  const { match: m, rewards, start } = useMatch()
  if (!m?.winner) return null
  const won = m.winner === 'player'
  return (
    <div className="overlay">
      <div className="endcard">
        <h1>{won ? '🏆 Victory!' : m.winner === 'draw' ? '🤝 Draw' : '💀 Defeat'}</h1>
        <p>{m.winReason}</p>
        {rewards && <div className="rewards">+{rewards.coins} 🪙 · +{rewards.gems} 💎 · +{rewards.materials} 🧱</div>}
        <div className="row">
          <button className="btn primary" onClick={() => start(m.difficulty)}>Rematch</button>
          <button className="btn" onClick={onExit}>Back to menu</button>
        </div>
      </div>
    </div>
  )
}

export function MatchScreen({ onExit }: { onExit: () => void }) {
  const { match: m, quit, end, hover, selected } = useMatch()
  if (!m) return null
  const mine = m.turn === 'player' && !m.winner && !m.battle
  const sel = selected ? getUnit(m, selected) : undefined
  const hv = hover ? getUnit(m, hover) : undefined
  const info = hv ?? sel
  const enemyInfo = hv && sel && hv.side !== sel.side ? winOdds(figOf(sel), figOf(hv), { boost: m.armed === 'boost', double: m.armed === 'double' }) : null
  return (
    <div className="match">
      <TypeLegend />
      <div className="match-board">
        <Roster side="ai" />
        <Board />
        <Roster side="player" />
      </div>
      <aside className="side">
        <div className={`turnbar ${m.turn}`}>
          <b>{m.turn === 'player' ? 'Your turn' : 'AI turn'}</b>
          <span>Round {m.turnCount} · {m.difficulty}</span>
        </div>
        <Hint />
        <div className="actions">
          <span className={m.moved ? 'done' : ''}>① Move{m.moved ? ' ✓' : ''}</span>
          <span className={m.attacked ? 'done' : ''}>② Attack{m.attacked ? ' ✓' : ''}</span>
          <button className="btn primary" disabled={!mine} onClick={end}>End turn</button>
        </div>
        <Plates />
        {info && (
          <div className="info">
            <Sprite fig={figOf(info)} size={56} />
            <div>
              <b>{figOf(info).name}</b> <small>({info.side === 'player' ? 'yours' : 'enemy'})</small>
              <div className="ftypes">{figOf(info).types.map((t) => <span key={t} className={`tag t-${t}`}>{t}</span>)} <span className="tag">MP {figOf(info).mp}</span></div>
              {enemyInfo && <small>Your odds: win {Math.round(enemyInfo.win * 100)}% · tie {Math.round(enemyInfo.tie * 100)}% · lose {Math.round(enemyInfo.lose * 100)}%</small>}
            </div>
            <Wheel fig={figOf(info)} size={72} labels={false} />
          </div>
        )}
        <Log />
        <div className="row">
          <button className="btn danger" onClick={() => { quit(); onExit() }}>Forfeit</button>
          <small className="muted">Bench: you {benchUnits(m, 'player').length} · AI {benchUnits(m, opp('player')).length}</small>
        </div>
      </aside>
      <BattleOverlay />
      <EndOverlay onExit={() => { quit(); onExit() }} />
    </div>
  )
}
