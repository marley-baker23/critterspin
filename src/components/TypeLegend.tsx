import { ALL_TYPES, BEATS, type PType } from '../data/figures.ts'
import { figOf, getUnit } from '../game/engine.ts'
import { useMatch } from '../store/matchStore.ts'

/** Type-advantage cheat sheet. Types of the selected / hovered figure are highlighted. */
export function TypeLegend() {
  const { match: m, selected, hover } = useMatch()
  const u = (hover && m && getUnit(m, hover)) || (selected && m && getUnit(m, selected)) || null
  const mine: PType[] = u ? figOf(u).types : []
  return (
    <aside className="legend">
      <h3>Type advantages</h3>
      <p className="legend-note"><b>Attacker → strong against.</b> +20 power when you hold the edge, −20 when they do.</p>
      {ALL_TYPES.map((t) => (
        <div key={t} className={`legend-row ${mine.includes(t) ? 'me' : ''}`}>
          <span className={`tag t-${t}`}>{t}</span>
          <span className="arrow">▶</span>
          <span className="legend-targets">
            {BEATS[t].length
              ? BEATS[t].map((b) => <span key={b} className={`dot t-${b}`} title={b} />)
              : <em>—</em>}
          </span>
        </div>
      ))}
      <p className="legend-note">Dots: hover for the type name.</p>
    </aside>
  )
}
