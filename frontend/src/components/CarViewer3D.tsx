import { useRef, useState } from 'react'
import type { CarCategory, MyCar } from '../lib/clientData'

const COLORS: Record<string, string> = {
  vermelho: '#dc2626', azul: '#2563eb', preto: '#1f2937', branco: '#f1f5f9', prata: '#cbd5e1',
  cinza: '#94a3b8', verde: '#16a34a', amarelo: '#facc15', laranja: '#ea580c', marrom: '#78350f',
}
const colorOf = (c: string | null) => COLORS[(c ?? '').toLowerCase().trim()] ?? '#0891b2'

/** Silhueta lateral por categoria (viewBox 320x140). */
function Body({ categoria, fill, detail }: { categoria: CarCategory; fill: string; detail: boolean }) {
  const glass = detail ? '#e0f2fe' : fill
  const wheel = (x: number) => (
    <g key={x}>
      <circle cx={x} cy={108} r={22} fill={detail ? '#0f172a' : fill} />
      {detail && <><circle cx={x} cy={108} r={11} fill="#94a3b8" /><circle cx={x} cy={108} r={4} fill="#0f172a" /></>}
    </g>
  )
  switch (categoria) {
    case 'Motorcycle':
      return <g>
        {wheel(70)}{wheel(250)}
        <path d="M70 108 L130 62 L200 62 L250 108 M130 62 L112 40 L150 40 M175 62 L205 36 L232 40" stroke={fill} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M128 60 Q160 34 205 56 L190 74 L130 74 Z" fill={fill} />
        <rect x="108" y="36" width="46" height="9" rx="4" fill={detail ? '#0f172a' : fill} />
      </g>
    case 'Pickup':
      return <g>
        <path d="M18 98 L18 66 L128 66 L150 36 L206 36 L222 66 L298 66 L304 98 Z" fill={fill} />
        <path d="M156 42 L202 42 L214 64 L146 64 Z" fill={glass} />
        {wheel(80)}{wheel(246)}
      </g>
    case 'Van':
      return <g>
        <path d="M14 98 L14 38 Q14 26 28 26 L232 26 Q252 26 262 52 L304 66 L306 98 Z" fill={fill} />
        <path d="M234 34 L256 56 L206 56 L206 34 Z" fill={glass} />
        <rect x="36" y="38" width="130" height="26" rx="4" fill={glass} />
        {wheel(76)}{wheel(246)}
      </g>
    case 'Suv':
      return <g>
        <path d="M14 98 L16 62 Q20 52 40 48 L84 44 L104 10 L232 10 L262 48 L294 60 Q306 66 306 98 Z" fill={fill} />
        <path d="M112 16 L152 16 L152 46 L92 46 Z M160 16 L226 16 L250 46 L160 46 Z" fill={glass} />
        {wheel(76)}{wheel(244)}
      </g>
    case 'Sedan':
      return <g>
        <path d="M12 98 L16 72 Q20 64 40 62 L104 56 L138 30 L212 30 L248 58 L298 66 Q306 70 308 98 Z" fill={fill} />
        <path d="M142 36 L172 36 L172 58 L116 58 Z M180 36 L210 36 L234 58 L180 58 Z" fill={glass} />
        {wheel(76)}{wheel(244)}
      </g>
    default: // Hatch
      return <g>
        <path d="M16 98 L18 70 Q22 62 40 60 L92 56 L118 28 L226 28 L252 58 L292 66 Q304 70 304 98 Z" fill={fill} />
        <path d="M122 34 L168 34 L168 56 L102 56 Z M176 34 L222 34 L240 56 L176 56 Z" fill={glass} />
        {wheel(76)}{wheel(240)}
      </g>
  }
}

const LAYERS = [-28, -21, -14, -7, 0, 7, 14, 21, 28]

/** Carro "3D": várias camadas SVG empilhadas em profundidade + inclinação seguindo o mouse. */
export default function CarViewer3D({ car }: { car: MyCar }) {
  const stage = useRef<HTMLDivElement>(null)
  const [rot, setRot] = useState<{ x: number; y: number } | null>(null)
  const fill = colorOf(car.cor)

  function onMove(e: React.PointerEvent) {
    const r = stage.current?.getBoundingClientRect()
    if (!r) return
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    setRot({ y: px * 70, x: -py * 20 })
  }

  return (
    <div
      ref={stage}
      onPointerMove={onMove}
      onPointerLeave={() => setRot(null)}
      className="relative h-64 select-none overflow-hidden rounded-2xl bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300 ring-1 ring-inset ring-slate-200"
      style={{ perspective: '900px' }}
      aria-label={`${car.marca} ${car.modelo} em 3D`}
      role="img"
    >
      <div className="absolute inset-x-0 bottom-0 h-24 bg-[radial-gradient(ellipse_at_center,rgba(8,145,178,.22),transparent_70%)]" />
      <div
        className={`absolute left-1/2 top-1/2 h-[140px] w-[320px] -translate-x-1/2 -translate-y-[50%] ${rot ? '' : 'wg-car-sway'}`}
        style={{
          transformStyle: 'preserve-3d',
          transform: rot ? `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` : undefined,
          transition: rot ? 'transform .08s linear' : 'transform .6s ease',
        }}
      >
        {/* sombra no chão */}
        <div className="absolute left-[6%] top-[78%] h-10 w-[88%] rounded-[50%] bg-black/40 blur-md" style={{ transform: 'rotateX(80deg) translateZ(-30px)' }} />
        {LAYERS.map((z) => (
          <svg key={z} viewBox="0 0 320 140" className="absolute inset-0 h-full w-full" style={{ transform: `translateZ(${z}px)` }} aria-hidden>
            <Body categoria={car.categoria} fill={z === 28 ? fill : shade(fill, (28 - z) / 120)} detail={z === 28} />
          </svg>
        ))}
      </div>
      <p className="absolute bottom-3 left-4 text-[11px] font-medium text-slate-500">Passe o mouse para girar</p>
    </div>
  )
}

/** Escurece um hex (#rrggbb) em `amount` (0..1). */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.round(v * (1 - amount)))
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}
