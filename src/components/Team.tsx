import { FIGURES } from '../data/figures.ts'
import { useProfile } from '../store/profileStore.ts'
import { FigureCard } from './FigureCard.tsx'

export function Team() {
  const { owned, team, setTeam } = useProfile()
  const toggle = (id: string) => setTeam(team.includes(id) ? team.filter((x) => x !== id) : team.length < 6 ? [...team, id] : team)
  return (
    <div className="page">
      <h1>Team Builder</h1>
      <p className="muted">Choose 6 figures. The first 3 start on the board; the rest wait on the bench. Click to add or remove.</p>
      <div className="teamstrip">
        {Array.from({ length: 6 }).map((_, i) => {
          const f = FIGURES.find((x) => x.id === team[i])
          return f ? <FigureCard key={f.id} fig={f} selected badge={i < 3 ? 'Starter' : 'Bench'} onClick={() => toggle(f.id)} />
            : <div key={i} className="fcard empty">Empty slot</div>
        })}
      </div>
      <h2>Collection <small>({owned.length}/{FIGURES.length})</small></h2>
      <div className="grid">
        {FIGURES.map((f) => owned.includes(f.id)
          ? <FigureCard key={f.id} fig={f} selected={team.includes(f.id)} onClick={() => toggle(f.id)} />
          : <FigureCard key={f.id} fig={f} dim badge="Locked" />)}
      </div>
    </div>
  )
}
