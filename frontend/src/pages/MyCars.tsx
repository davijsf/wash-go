import { useCallback, useEffect, useState } from 'react'
import CarViewer3D from '../components/CarViewer3D'
import ClientLayout from '../components/ClientLayout'
import VehicleForm, { type VehiclePayload } from '../components/VehicleForm'
import { getErrorMessage } from '../lib/api'
import { getMyCars, type MyCar } from '../lib/clientData'
import { createVehicle, deleteVehicle } from '../services/booking'

const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const LABEL: Record<string, string> = { Hatch: 'Hatch', Sedan: 'Sedan', Suv: 'SUV', Pickup: 'Picape', Motorcycle: 'Moto', Van: 'Van' }

export default function MyCars() {
  const [cars, setCars] = useState<MyCar[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const list = await getMyCars()
    setCars(list)
    setSelected((cur) => (cur && list.some((c) => c.id === cur) ? cur : list[0]?.id ?? null))
  }, [])

  useEffect(() => {
    load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [load])

  async function onCreate(payload: VehiclePayload) {
    setSaving(true)
    setError('')
    try {
      const created = await createVehicle(payload)
      await load()
      setSelected(String((created as { id: string | number }).id))
      setAdding(false)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove(car: MyCar) {
    if (!window.confirm(`Remover ${car.marca} ${car.modelo}?`)) return
    setError('')
    try {
      await deleteVehicle(car.id)
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }

  const car = cars.find((c) => c.id === selected)

  return (
    <ClientLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meus carros</h1>
          <p className="mt-1 text-sm text-slate-500">Seus veículos cadastrados. A categoria define o preço dos serviços.</p>
        </div>
        {!adding && <button onClick={() => setAdding(true)} className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700">＋ Adicionar carro</button>}
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {adding && (
        <div className="mb-8">
          <VehicleForm saving={saving} onSubmit={onCreate} />
          <button onClick={() => setAdding(false)} className="mt-3 text-sm text-slate-500 hover:text-slate-800">Cancelar</button>
        </div>
      )}

      {loading ? <p className="text-sm text-slate-500">Carregando...</p> : cars.length === 0 ? (
        !adding && <div className={`${panel} flex flex-col items-center px-6 py-14 text-center`}><span className="text-4xl">🚗</span><h2 className="mt-3 text-lg font-bold">Nenhum carro cadastrado</h2><p className="mt-1 max-w-sm text-sm text-slate-500">Cadastre seu veículo para ver o preço de cada serviço e agendar.</p></div>
      ) : (
        <section className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
          <article className={`${panel} p-4 sm:p-5`}>
            {car && <>
              <CarViewer3D car={car} />
              <div className="mt-4"><p className="text-lg font-bold text-slate-900">{car.marca} {car.modelo}</p><p className="text-sm text-slate-500">{car.ano} · {LABEL[car.categoria]}{car.cor ? ` · ${car.cor}` : ''}</p></div>
            </>}
          </article>
          <ul className="space-y-3">
            {cars.map((c) => (
              <li key={c.id} className={`${panel} flex items-center gap-3 p-4 transition ${c.id === selected ? 'border-cyan-400 ring-2 ring-cyan-500/15' : ''}`}>
                <button onClick={() => setSelected(c.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-bold text-slate-900">{c.marca} {c.modelo}</span>
                  <span className="block text-sm text-slate-500">{c.ano} · {LABEL[c.categoria]}{c.cor ? ` · ${c.cor}` : ''}</span>
                </button>
                <button onClick={() => remove(c)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Remover</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ClientLayout>
  )
}
