import { useEffect, useState } from 'react'
import { DISK_SLICES, type FigureDef } from '../data/figures.ts'

export const powerColor = (p: number) =>
  ({ 0: '#475569', 10: '#3b82f6', 20: '#22c55e', 30: '#eab308', 40: '#f97316', 50: '#ef4444', 60: '#ec4899', 70: '#a855f7', 80: '#6366f1', 100: '#facc15' } as Record<number, string>)[p] ?? '#94a3b8'

export function diskGradient(fig: FigureDef) {
  let acc = 0
  const stops = fig.disk.map((s) => {
    const a = (acc / DISK_SLICES) * 360
    acc += s.slices
    const b = (acc / DISK_SLICES) * 360
    return `${powerColor(s.power)} ${a}deg ${b}deg`
  })
  return `conic-gradient(${stops.join(',')})`
}

/** A Data Disk. If `idx` is given the wheel spins and lands on that slice under the top pointer. */
export function Wheel({ fig, idx, size = 150, labels = true }: { fig: FigureDef; idx?: number; size?: number; labels?: boolean }) {
  const [rot, setRot] = useState(0)
  useEffect(() => {
    if (idx === undefined) return
    const target = 360 * 5 - ((idx + 0.5) / DISK_SLICES) * 360
    const t = setTimeout(() => setRot(target), 60)
    return () => clearTimeout(t)
  }, [idx])
  let acc = 0
  return (
    <div className="wheel-wrap" style={{ width: size, height: size }}>
      {idx !== undefined && <div className="wheel-pointer" />}
      <div className="wheel" style={{ background: diskGradient(fig), transform: `rotate(${rot}deg)`, transition: idx !== undefined ? 'transform 2.3s cubic-bezier(.12,.65,.12,1)' : 'none' }}>
        {labels && fig.disk.map((s, i) => {
          const mid = ((acc + s.slices / 2) / DISK_SLICES) * 360
          acc += s.slices
          if (s.slices < 8) return null
          return (
            <span key={i} className="wheel-label" style={{ transform: `rotate(${mid}deg) translateY(${-size * 0.34}px)`, fontSize: size * 0.1 }}>
              {s.power}
            </span>
          )
        })}
        <div className="wheel-hub" />
      </div>
    </div>
  )
}
