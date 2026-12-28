import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Bike, CalendarPlus, Car, Plus, Trash2, Truck, X } from 'lucide-react'
import ClientLayout from '../components/ClientLayout'
import VehicleForm, { type VehiclePayload } from '../components/VehicleForm'
import { getErrorMessage } from '../lib/api'
import { getMyCars, type MyCar } from '../lib/clientData'
import { createVehicle, deleteVehicle } from '../services/booking'

const LABEL: Record<string, string> = {
  Hatch: 'Hatch',
  Sedan: 'Sedan',
  Suv: 'SUV',
  Pickup: 'Picape',
  Motorcycle: 'Moto',
  Van: 'Van',
}

const COLOR_BORDER: Record<string, string> = {
  vermelho: 'border-l-red-500',
  azul: 'border-l-blue-600',
  preta: 'border-l-slate-800',
  preto: 'border-l-slate-800',
  branco: 'border-l-slate-300',
  prata: 'border-l-slate-300',
  cinza: 'border-l-slate-400',
  verde: 'border-l-emerald-600',
  amarelo: 'border-l-amber-400',
  laranja: 'border-l-orange-500',
  marrom: 'border-l-amber-800',
  rosa: 'border-l-pink-500',
}

const COLOR_DOT: Record<string, string> = {
  vermelho: 'bg-red-500',
  azul: 'bg-blue-600',
  preta: 'bg-slate-800',
  preto: 'bg-slate-800',
  branco: 'bg-slate-200 ring-1 ring-slate-300',
  prata: 'bg-slate-300',
  cinza: 'bg-slate-400',
  verde: 'bg-emerald-600',
  amarelo: 'bg-amber-400',
  laranja: 'bg-orange-500',
  marrom: 'bg-amber-800',
  rosa: 'bg-pink-500',
}

function colorBorderClass(cor: string | null) {
  const key = (cor ?? '').toLowerCase().trim()
  return COLOR_BORDER[key] ?? 'border-l-cyan-600'
}

function colorDotClass(cor: string | null) {
  const key = (cor ?? '').toLowerCase().trim()
  return COLOR_DOT[key] ?? 'bg-cyan-600'
}

function getCategoryIcon(categoria: string) {
  if (categoria === 'Motorcycle') return Bike
  if (categoria === 'Pickup' || categoria === 'Van') return Truck
  return Car
}

export default function MyCars() {
  const [cars, setCars] = useState<MyCar[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [targetCar, setTargetCar] = useState<MyCar | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const list = await getMyCars()
    setCars(list)
  }, [])

  useEffect(() => {
    load()
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!targetCar) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !removing) setTargetCar(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [targetCar, removing])

  async function onCreate(payload: VehiclePayload) {
    setSaving(true)
    setError('')
    try {
      await createVehicle(payload)
      await load()
      setAdding(false)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function confirmRemove() {
    if (!targetCar) return
    setError('')
    setRemoving(true)
    try {
      await deleteVehicle(targetCar.id)
      await load()
      setTargetCar(null)
    } catch (e) {
      setError(getErrorMessage(e))
      setTargetCar(null)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <ClientLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meus carros</h1>
          <p className="mt-1 text-sm text-slate-500">
            Seus veículos cadastrados. A categoria define o preço dos serviços.
          </p>
        </div>
        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700"
          >
            <Plus size={18} />
            Adicionar carro
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {adding && (
        <div className="mb-8">
          <VehicleForm saving={saving} onSubmit={onCreate} />
          <button onClick={() => setAdding(false)} className="mt-3 text-sm text-slate-500 hover:text-slate-800">
            Cancelar
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando...</p>
      ) : cars.length === 0 ? (
        !adding && (
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
              <Car size={24} />
            </div>
            <h2 className="mt-3 text-lg font-bold text-slate-900">Nenhum carro cadastrado</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Cadastre seu veículo para ver o preço de cada serviço e agendar.
            </p>
          </div>
        )
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cars.map((car) => {
            const Icon = getCategoryIcon(car.categoria)
            return (
              <article
                key={car.id}
                className={`flex flex-col justify-between rounded-2xl border border-l-4 border-slate-200 ${colorBorderClass(car.cor)} bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <Icon size={22} strokeWidth={1.8} />
                    </div>
                    <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                      {LABEL[car.categoria] ?? car.categoria}
                    </span>
                  </div>

                  <h2 className="mt-4 text-base font-bold text-slate-900">
                    {car.marca} {car.modelo}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Ano {car.ano}</span>
                    {car.cor && (
                      <span className="inline-flex items-center gap-1.5">
                        <span>·</span>
                        <span className={`h-2.5 w-2.5 rounded-full ${colorDotClass(car.cor)}`} />
                        <span className="capitalize">{car.cor}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <Link
                    to={`/agendar?vehicleId=${car.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
                  >
                    <CalendarPlus size={16} />
                    Agendar lavagem
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTargetCar(car)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                    Remover
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      )}

      {targetCar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-car-modal-title"
          onClick={() => !removing && setTargetCar(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 id="remove-car-modal-title" className="text-lg font-bold text-slate-900">
                    Remover veículo?
                  </h2>
                  <p className="text-xs text-slate-500">Esta ação não poderá ser desfeita.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={removing}
                onClick={() => setTargetCar(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fechar modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">
                {targetCar.marca} {targetCar.modelo}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Ano {targetCar.ano}</span>
                <span>·</span>
                <span>{LABEL[targetCar.categoria] ?? targetCar.categoria}</span>
                {targetCar.cor && (
                  <span className="inline-flex items-center gap-1.5">
                    <span>·</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${colorDotClass(targetCar.cor)}`} />
                    <span className="capitalize">{targetCar.cor}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={removing}
                onClick={() => setTargetCar(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Manter veículo
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={confirmRemove}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
              >
                {removing ? 'Removendo...' : 'Confirmar remoção'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ClientLayout>
  )
}