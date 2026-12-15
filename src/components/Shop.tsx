import { useState } from 'react'
import { CRAFT_COST, FIG, FIGURES, RARITY_COLOR, RARITY_ORDER } from '../data/figures.ts'
import { PACKS, useProfile, type PackKind, type PullResult } from '../store/profileStore.ts'
import { FigureCard } from './FigureCard.tsx'

export function Shop() {
  const p = useProfile()
  const [pulls, setPulls] = useState<PullResult[] | null>(null)
  const [tab, setTab] = useState<'packs' | 'exchange'>('packs')
  const open = (k: PackKind) => setPulls(p.openPack(k))
  const unowned = FIGURES.filter((f) => !p.owned.includes(f.id)).sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity))
  return (
    <div className="page">
      <h1>Shop</h1>
      <div className="tabs">
        <button className={tab === 'packs' ? 'on' : ''} onClick={() => setTab('packs')}>Booster Packs</button>
        <button className={tab === 'exchange' ? 'on' : ''} onClick={() => setTab('exchange')}>Material Exchange</button>
      </div>
      {tab === 'packs' ? (
        <div className="packs">
          {(Object.keys(PACKS) as PackKind[]).map((k) => {
            const pk = PACKS[k]
            const can = p[pk.currency] >= pk.cost
            return (
              <div key={k} className={`pack ${k}`}>
                <div className="pack-art">{k === 'standard' ? '🎴' : '✨'}</div>
                <h2>{pk.name}</h2>
                <p>{pk.blurb}</p>
                <div className="odds">{RARITY_ORDER.map((r) => <span key={r} style={{ color: RARITY_COLOR[r] }}>{r} {pk.odds[r]}%</span>)}</div>
                <button className="btn primary" disabled={!can} onClick={() => open(k)}>
                  Open · {pk.cost} {pk.currency === 'coins' ? '🪙' : '💎'}
                </button>
              </div>
            )
          })}
          <p className="muted wide">Duplicates turn into 🧱 Materials. Win matches to earn coins, gems and materials.</p>
        </div>
      ) : (
        <>
          <p className="muted">Spend 🧱 Materials to craft any figure you don’t own yet. You have <b>{p.materials} 🧱</b>.</p>
          <div className="grid">
            {unowned.length === 0 && <p>You own every figure — amazing!</p>}
            {unowned.map((f) => (
              <FigureCard key={f.id} fig={f}>
                <button className="btn small primary" disabled={p.materials < CRAFT_COST[f.rarity]} onClick={() => p.craft(f.id)}>
                  Craft · {CRAFT_COST[f.rarity]} 🧱
                </button>
              </FigureCard>
            ))}
          </div>
        </>
      )}
      {pulls && (
        <div className="overlay" onClick={() => setPulls(null)}>
          <div className="reveal" onClick={(e) => e.stopPropagation()}>
            <h2>Pack opened!</h2>
            <div className="reveal-row">
              {pulls.map((r, i) => (
                <div key={i} className="flip" style={{ animationDelay: `${i * 0.5}s` }}>
                  <FigureCard fig={FIG[r.fid]} badge={r.dupe ? `Duplicate +${r.materials} 🧱` : 'NEW!'} />
                </div>
              ))}
            </div>
            <button className="btn primary" onClick={() => setPulls(null)}>Nice!</button>
          </div>
        </div>
      )}
    </div>
  )
}
