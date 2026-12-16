import { useEffect, useState } from 'react'
import type { Difficulty } from './game/engine.ts'
import { Account } from './components/Account.tsx'
import { useAuth } from './store/authStore.ts'
import { MatchScreen } from './components/Match.tsx'
import { Shop } from './components/Shop.tsx'
import { Team } from './components/Team.tsx'
import { PLATES } from './game/engine.ts'
import { useMatch } from './store/matchStore.ts'
import { useProfile } from './store/profileStore.ts'

type Screen = 'home' | 'shop' | 'team' | 'match'

function Home({ go }: { go: (s: Screen) => void }) {
  const { team, wins, losses, reset } = useProfile()
  const start = useMatch((s) => s.start)
  const [diff, setDiff] = useState<Difficulty>('normal')
  const play = () => { start(diff); go('match') }
  return (
    <div className="page home">
      <h1 className="title">Critter<span>spin</span></h1>
      <p className="lead">An original single-player tactical board battler. Move critters, spin Data Disks, reach the enemy goal.</p>
      <div className="diff">
        {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
          <button key={d} className={diff === d ? 'on' : ''} onClick={() => setDiff(d)}>{d}</button>
        ))}
      </div>
      <button className="btn primary big" disabled={team.length !== 6} onClick={play}>⚔️ Play vs AI</button>
      {team.length !== 6 && <p className="warn">Your team needs exactly 6 figures — fix it in Team.</p>}
      <div className="row">
        <button className="btn" onClick={() => go('team')}>🧩 Team</button>
        <button className="btn" onClick={() => go('shop')}>🎴 Shop</button>
      </div>
      <p className="muted">Record: {wins} wins · {losses} losses</p>
      <details className="rules">
        <summary>How to play</summary>
        <ul>
          <li><b>Win</b> by moving any figure onto the enemy goal, or by knocking out all 6 enemy figures.</li>
          <li><b>Each turn:</b> one <b>Move</b> (walk up to the figure’s MP through empty nodes, or deploy a benched figure) and one <b>Attack</b> on an adjacent enemy.</li>
          <li><b>Duel:</b> both figures spin their Data Disk. Power is adjusted ±20 by type matchups; higher total wins and the loser is knocked out. Ties change nothing.</li>
          <li><b>Plates</b> (one per turn, each once per match): {Object.values(PLATES).map((p) => `${p.icon} ${p.name}`).join(', ')}.</li>
          <li><b>Odds preview:</b> select a figure and the % above each attackable enemy is your exact chance to win.</li>
          <li><b>AI:</b> reads its reasoning in the match log. Harder AIs use plates and play smarter.</li>
        </ul>
      </details>
      <button className="link" onClick={() => confirm('Reset all progress?') && reset()}>Reset save data</button>
    </div>
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const { coins, gems, materials } = useProfile()
  const inMatch = screen === 'match'
  useEffect(() => { useAuth.getState().init() }, [])
  return (
    <div className="app">
      <header className="top">
        <button className="brand" onClick={() => !inMatch && setScreen('home')}>Critterspin</button>
        {!inMatch && <nav>
          <button onClick={() => setScreen('home')}>Home</button>
          <button onClick={() => setScreen('team')}>Team</button>
          <button onClick={() => setScreen('shop')}>Shop</button>
        </nav>}
        <div className="wallet"><Account /><span>🪙 {coins}</span><span>💎 {gems}</span><span>🧱 {materials}</span></div>
      </header>
      <main>
        {screen === 'home' && <Home go={setScreen} />}
        {screen === 'shop' && <Shop />}
        {screen === 'team' && <Team />}
        {screen === 'match' && <MatchScreen onExit={() => setScreen('home')} />}
      </main>
      <footer className="foot">Made for MIS325 · Original game and artwork, inspired by classic tactical board-battlers.</footer>
    </div>
  )
}
