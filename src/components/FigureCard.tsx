import { creatureArt } from '../data/art.ts'
import { RARITY_COLOR, type FigureDef } from '../data/figures.ts'
import { Wheel } from './Wheel.tsx'

export function Sprite({ fig, size = 64 }: { fig: FigureDef; size?: number }) {
  return <img className="sprite" src={creatureArt(fig)} alt={fig.name} width={size} height={size} loading="lazy" />
}

export function FigureCard({ fig, onClick, selected, dim, badge, children }: {
  fig: FigureDef; onClick?: () => void; selected?: boolean; dim?: boolean; badge?: string; children?: React.ReactNode
}) {
  return (
    <div className={`fcard ${selected ? 'sel' : ''} ${dim ? 'dim' : ''} ${onClick ? 'clickable' : ''}`}
      style={{ ['--rc' as string]: RARITY_COLOR[fig.rarity] }} onClick={onClick}>
      {badge && <span className="fbadge">{badge}</span>}
      <Sprite fig={fig} size={84} />
      <div className="fname">{fig.name}</div>
      <div className="fmeta">
        <span style={{ color: RARITY_COLOR[fig.rarity] }}>{fig.rarity}</span> · MP {fig.mp}
      </div>
      <div className="ftypes">{fig.types.map((t) => <span key={t} className={`tag t-${t}`}>{t}</span>)}</div>
      <Wheel fig={fig} size={64} labels={false} />
      {children}
    </div>
  )
}
