import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '../lib/api'
import { getFipeBrands, getFipeModels, getFipeYears, type FipeItem, type FipeType } from '../services/fipe'

export type VehicleCategory = 'Hatch' | 'Sedan' | 'Suv' | 'Pickup' | 'Motorcycle' | 'Van'

export interface VehiclePayload {
  brand: string
  model: string
  year: number
  category: VehicleCategory
  color?: string
}

const CATEGORIES: { value: VehicleCategory; label: string }[] = [
  { value: 'Hatch', label: 'Hatch' },
  { value: 'Sedan', label: 'Sedan' },
  { value: 'Suv', label: 'SUV' },
  { value: 'Pickup', label: 'Picape' },
  { value: 'Motorcycle', label: 'Moto' },
  { value: 'Van', label: 'Van' },
]

/** A FIPE não informa a carroceria; isto é só uma sugestão (o usuário confere/corrige). */
function suggestCategory(type: FipeType, model: string): VehicleCategory {
  if (type === 'motorcycles') return 'Motorcycle'
  const m = model.toLowerCase()
  if (/\b(strada|saveiro|toro|hilux|s10|ranger|amarok|oroch|montana|frontier|l200|triton|ram|f-250|maverick)\b/.test(m)) return 'Pickup'
  if (/\b(master|sprinter|ducato|boxer|transit|kombi|daily|expert|jumper|doblo|doblò|berlingo|partner)\b/.test(m)) return 'Van'
  if (/\b(suv|compass|renegade|creta|tracker|kicks|hr-v|hrv|t-cross|nivus|pulse|fastback|duster|captur|corolla cross|sw4|tiguan|territory|ecosport|commander|taos)\b/.test(m)) return 'Suv'
  if (/\b(sedan|corolla|civic|cruze|jetta|virtus|versa|hb20s|cronos|logan|city|sentra|onix plus|cobalt|prisma|voyage|fusion)\b/.test(m)) return 'Sedan'
  return 'Hatch'
}

const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 disabled:opacity-50'
const trunc = (s: string, n: number) => (s.length > n ? s.slice(0, n).trim() : s)

interface Props {
  saving: boolean
  onSubmit: (payload: VehiclePayload) => void | Promise<void>
}

export default function VehicleForm({ saving, onSubmit }: Props) {
  const [type, setType] = useState<FipeType>('cars')
  const [manual, setManual] = useState(false)

  const [brands, setBrands] = useState<FipeItem[]>([])
  const [models, setModels] = useState<FipeItem[]>([])
  const [years, setYears] = useState<FipeItem[]>([])
  const [brandId, setBrandId] = useState('')
  const [modelId, setModelId] = useState('')
  const [yearCode, setYearCode] = useState('')
  const [modelFilter, setModelFilter] = useState('')

  const [brandText, setBrandText] = useState('')
  const [modelText, setModelText] = useState('')
  const [yearText, setYearText] = useState(String(new Date().getFullYear()))

  const [category, setCategory] = useState<VehicleCategory>('Hatch')
  const [color, setColor] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Marcas (ao trocar carro/moto)
  useEffect(() => {
    if (manual) return
    let cancelled = false
    setBrands([]); setModels([]); setYears([]); setBrandId(''); setModelId(''); setYearCode(''); setError('')
    setLoading(true)
    getFipeBrands(type)
      .then((d) => { if (!cancelled) setBrands(d) })
      .catch((e) => { if (!cancelled) { setError(getErrorMessage(e)); setManual(true) } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [type, manual])

  async function pickBrand(id: string) {
    setBrandId(id); setModelId(''); setYearCode(''); setModels([]); setYears([]); setModelFilter('')
    if (!id) return
    setLoading(true); setError('')
    try { setModels(await getFipeModels(type, id)) }
    catch (e) { setError(getErrorMessage(e)); setManual(true) }
    finally { setLoading(false) }
  }

  async function pickModel(id: string) {
    setModelId(id); setYearCode(''); setYears([])
    if (!id) return
    const m = models.find((x) => x.code === id)
    if (m) setCategory(suggestCategory(type, m.name))
    setLoading(true); setError('')
    try { setYears(await getFipeYears(type, brandId, id)) }
    catch (e) { setError(getErrorMessage(e)); setManual(true) }
    finally { setLoading(false) }
  }

  const filteredModels = useMemo(() => {
    const f = modelFilter.trim().toLowerCase()
    return f ? models.filter((m) => m.name.toLowerCase().includes(f)) : models
  }, [models, modelFilter])

  function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    let brand: string, model: string, year: number
    if (manual) {
      brand = brandText.trim(); model = modelText.trim(); year = Number(yearText)
    } else {
      brand = brands.find((b) => b.code === brandId)?.name ?? ''
      model = models.find((m) => m.code === modelId)?.name ?? ''
      year = parseInt(yearCode.split('-')[0], 10)
      if (year > 2100) year = new Date().getFullYear() // FIPE usa 32000 para "0 km"
    }
    if (!brand || !model || !Number.isFinite(year)) { setError('Preencha marca, modelo e ano.'); return }
    // o banco limita marca/modelo a 50 caracteres
    onSubmit({ brand: trunc(brand, 50), model: trunc(model, 50), year, category, color: color.trim() || undefined })
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-slate-900">Novo veículo</h3>
        <button type="button" onClick={() => setManual((m) => !m)} className="text-sm text-cyan-700 hover:underline">
          {manual ? 'Buscar na tabela FIPE' : 'Não encontrei / digitar manualmente'}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!manual && (
        <div className="flex gap-2">
          {(['cars', 'motorcycles'] as FipeType[]).map((t) => (
            <button key={t} type="button" onClick={() => { setType(t); if (t === 'motorcycles') setCategory('Motorcycle'); else setCategory('Hatch') }}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold ${type === t ? 'border-cyan-500 bg-cyan-50 text-cyan-700' : 'border-slate-200 text-slate-600'}`}>
              {t === 'cars' ? 'Carro' : 'Moto'}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {manual ? (
          <>
            <input required maxLength={50} placeholder="Marca" value={brandText} onChange={(e) => setBrandText(e.target.value)} className={field} />
            <input required maxLength={50} placeholder="Modelo" value={modelText} onChange={(e) => setModelText(e.target.value)} className={field} />
            <input required type="number" min={1950} max={new Date().getFullYear() + 1} placeholder="Ano" value={yearText} onChange={(e) => setYearText(e.target.value)} className={field} />
          </>
        ) : (
          <>
            <select required value={brandId} onChange={(e) => pickBrand(e.target.value)} disabled={loading && brands.length === 0} className={field} aria-label="Marca">
              <option value="">{loading && brands.length === 0 ? 'Carregando marcas...' : 'Marca'}</option>
              {brands.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>

            <div>
              <input placeholder="Filtrar modelos..." value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} disabled={!brandId} className={`${field} mb-2`} />
              <select required value={modelId} onChange={(e) => pickModel(e.target.value)} disabled={!brandId} className={field} aria-label="Modelo">
                <option value="">{brandId && models.length === 0 && loading ? 'Carregando modelos...' : 'Modelo'}</option>
                {filteredModels.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
              </select>
            </div>

            <select required value={yearCode} onChange={(e) => setYearCode(e.target.value)} disabled={!modelId} className={field} aria-label="Ano">
              <option value="">{modelId && years.length === 0 && loading ? 'Carregando anos...' : 'Ano'}</option>
              {years.map((y) => <option key={y.code} value={y.code}>{y.name}</option>)}
            </select>
          </>
        )}

        <div>
          <select value={category} onChange={(e) => setCategory(e.target.value as VehicleCategory)} className={field} aria-label="Categoria">
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <p className="mt-1 text-xs text-slate-400">Define o preço do serviço. Confira se está certa.</p>
        </div>

        <input maxLength={30} placeholder="Cor (opcional)" value={color} onChange={(e) => setColor(e.target.value)} className={field} />
      </div>

      <button type="submit" disabled={saving} className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60">
        {saving ? 'Cadastrando...' : 'Salvar veículo'}
      </button>
    </form>
  )
}
