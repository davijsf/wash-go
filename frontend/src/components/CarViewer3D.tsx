import { useEffect, useState } from 'react'
import { Bike, Car, ChevronLeft, ChevronRight } from 'lucide-react'
import type { CarCategory, MyCar } from '../lib/clientData'

type CommonsSearchResponse = {
  query?: {
    pages?: Record<
      string,
      {
        title?: string
        imageinfo?: Array<{
          url?: string
          thumburl?: string
          mime?: string
        }>
      }
    >
  }
}

const CACHE_PREFIX = 'wg_commons_car_v1:'

function cleanModelName(modelo: string) {
  return modelo
    .replace(/\b(1\.0|1\.3|1\.4|1\.5|1\.6|1\.8|2\.0|turbo|flex|aut\.?|cv|cd|tsi|tfsi)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildQueries(car: MyCar): string[] {
  const model = cleanModelName(car.modelo) || car.modelo
  const suffix = car.categoria === 'Motorcycle' ? 'motorcycle' : 'car'
  const queries = [
    `${car.ano ?? ''} ${car.marca} ${model} ${suffix}`.trim(),
    `${car.marca} ${model} ${suffix}`.trim(),
    `${car.marca} ${suffix}`.trim(),
  ]
  return Array.from(new Set(queries.filter(Boolean)))
}

function isValidPhoto(url: string, mime?: string) {
  const lower = url.toLowerCase()
  if (mime && !mime.startsWith('image/')) return false
  if (lower.endsWith('.svg') || lower.includes('logo') || lower.includes('icon')) return false
  return /\.(jpe?g|png|webp)(\?|$)/i.test(lower)
}

async function fetchCommonsPhotos(car: MyCar, signal: AbortSignal): Promise<string[]> {
  const cacheKey = `${CACHE_PREFIX}${car.categoria}:${car.marca}:${car.modelo}:${car.ano ?? ''}`.toLowerCase()

  try {
    const cached = sessionStorage.getItem(cacheKey)
    if (cached) {
      const parsed = JSON.parse(cached) as string[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Ignora falhas de storage em modo privado
  }

  const queries = buildQueries(car)

  for (const q of queries) {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: q,
      gsrlimit: '8',
      prop: 'imageinfo',
      iiprop: 'url|mime',
      iiurlwidth: '900',
    })

    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, { signal })
    if (!res.ok) continue

    const data = (await res.json()) as CommonsSearchResponse
    const pages = Object.values(data.query?.pages ?? {})
    const urls = pages
      .map((p) => {
        const info = p.imageinfo?.[0]
        const candidate = info?.thumburl || info?.url || ''
        return isValidPhoto(candidate, info?.mime) ? candidate : ''
      })
      .filter(Boolean)

    if (urls.length > 0) {
      const unique = Array.from(new Set(urls)).slice(0, 5)
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(unique))
      } catch {
        // Ignora quota excedida
      }
      return unique
    }
  }

  return []
}

function CategoryFallback({ categoria, marca, modelo }: { categoria: CarCategory; marca: string; modelo: string }) {
  const Icon = categoria === 'Motorcycle' ? Bike : Car
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-slate-600">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 text-cyan-700 shadow-sm ring-1 ring-slate-200">
        <Icon size={28} strokeWidth={1.8} />
      </div>
      <p className="text-sm font-semibold text-slate-800">
        {marca} {modelo}
      </p>
      <p className="max-w-xs text-xs text-slate-500">
        Nenhuma foto pública encontrada para este veículo. Categoria: <strong>{categoria}</strong>.
      </p>
    </div>
  )
}

export default function CarViewer3D({ car }: { car: MyCar }) {
  const [photos, setPhotos] = useState<string[]>([])
  const [idx, setIdx] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setIdx(0)

    fetchCommonsPhotos(car, controller.signal)
      .then((urls) => setPhotos(urls))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setPhotos([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [car.id, car.marca, car.modelo, car.ano, car.categoria])

  const currentPhoto = photos[idx]

  function removeBrokenPhoto() {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== idx)
      setIdx(0)
      return next
    })
  }

  return (
    <div
      className="relative flex h-64 select-none items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300 ring-1 ring-inset ring-slate-200"
      aria-label={`${car.marca} ${car.modelo}`}
      role="img"
    >
      {loading ? (
        <p className="text-xs font-medium text-slate-500">Buscando fotos do veículo...</p>
      ) : currentPhoto ? (
        <>
          <img
            src={currentPhoto}
            alt={`${car.marca} ${car.modelo}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={removeBrokenPhoto}
            className="h-full w-full object-cover"
          />

          {photos.length > 1 && (
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
              <span className="rounded-full bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
                Foto {idx + 1} de {photos.length} · Wikimedia Commons
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setIdx((i) => (i - 1 + photos.length) % photos.length)}
                  className="rounded-full bg-white/90 p-1.5 text-slate-800 shadow hover:bg-white"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIdx((i) => (i + 1) % photos.length)}
                  className="rounded-full bg-white/90 p-1.5 text-slate-800 shadow hover:bg-white"
                  aria-label="Próxima foto"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <CategoryFallback categoria={car.categoria} marca={car.marca} modelo={car.modelo} />
      )}
    </div>
  )
}