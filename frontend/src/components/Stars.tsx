import { useState } from 'react'

/** Estrelas somente leitura. */
export function Stars({ value, size = 'text-base' }: { value: number; size?: string }) {
  const full = Math.round(value)
  return (
    <span className={`${size} leading-none text-amber-500`} role="img" aria-label={`Nota ${value.toFixed(1)} de 5`}>
      {'★'.repeat(full)}<span className="text-slate-300">{'★'.repeat(5 - full)}</span>
    </span>
  )
}

/** Nota + quantidade, para cards de lava-jato ("★ 4,8 (32)"). */
export function RatingBadge({ nota, total }: { nota?: number; total?: number }) {
  if (!total) return <span className="text-xs text-slate-400">Sem avaliações ainda</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="text-amber-500" aria-hidden>★</span>
      <strong className="text-slate-900">{(nota ?? 0).toFixed(1).replace('.', ',')}</strong>
      <span className="text-xs text-slate-400">({total} {total === 1 ? 'avaliação' : 'avaliações'})</span>
    </span>
  )
}

const WORDS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente']

/** Seletor de nota 1–5 acessível (radio group com botões). */
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Nota de 1 a 5" className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
            onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}
            className={`text-3xl leading-none transition hover:scale-110 ${n <= shown ? 'text-amber-500' : 'text-slate-300'}`}
          >★</button>
        ))}
      </div>
      <span className="text-sm font-medium text-slate-500">{WORDS[shown]}</span>
    </div>
  )
}
