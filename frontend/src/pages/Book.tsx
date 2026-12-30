import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClientLayout from '../components/ClientLayout'
import VehicleForm, { type VehiclePayload } from '../components/VehicleForm'
import { getErrorMessage } from '../lib/api'
import {
  getCarWashes, getCarWashServices, getMyVehicles, createVehicle, createBooking, getAvailability,
  type CarWash, type CarWashService, type Vehicle, type Slot,
} from '../services/booking'

import { RatingBadge } from '../components/Stars'

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10'
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60'
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const STEPS = ['Lava-jato', 'Serviço', 'Veículo', 'Horário']

/** Data de hoje em Brasília (yyyy-MM-dd). */
const todayBR = (add = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + add * 86_400_000))

function minutesOf(d: string | number) {
  if (typeof d === 'number') return d
  if (d.includes(':')) { const [h, m] = d.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
  return Number(d) || 0
}

export default function Book() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [preferredVehicleId] = useState<string | null>(() => searchParams.get('vehicleId'))

  const [carWashes, setCarWashes] = useState<CarWash[]>([])
  const [services, setServices] = useState<CarWashService[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [carWash, setCarWash] = useState<CarWash | null>(null)
  const [service, setService] = useState<CarWashService | null>(null)
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [date, setDate] = useState(todayBR())
  const [slots, setSlots] = useState<Slot[]>([])
  const [slot, setSlot] = useState<Slot | null>(null)
  const [step, setStep] = useState(1)
  const [query, setQuery] = useState('')
  const [addingVehicle, setAddingVehicle] = useState(false)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getCarWashes().then(setCarWashes).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setSlot(null)
    setSlots([])
    if (step !== 4 || !carWash || !service || !date) return
    let cancelled = false
    setLoadingSlots(true)
    getAvailability(carWash.id, service.id, date)
      .then((d) => { if (!cancelled) setSlots(d.horarios) })
      .catch((e) => { if (!cancelled) setError(getErrorMessage(e)) })
      .finally(() => { if (!cancelled) setLoadingSlots(false) })
    return () => { cancelled = true }
  }, [step, carWash, service, date])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return carWashes
    return carWashes.filter((c) => `${c.nome} ${c.bairro} ${c.cidade} ${c.estado}`.toLowerCase().includes(q))
  }, [carWashes, query])

  const price = service?.precos.find((p) => p.vehicleCategory === vehicle?.category)?.price

  async function chooseCarWash(c: CarWash) {
    setBusy(true); setError('')
    try {
      setServices(await getCarWashServices(c.id))
      setCarWash(c); setService(null); setStep(2)
    } catch (e) { setError(getErrorMessage(e)) } finally { setBusy(false) }
  }

  async function toVehicle() {
    setBusy(true); setError('')
    try {
      const list = await getMyVehicles()
      setVehicles(list)
      setAddingVehicle(list.length === 0)

      if (list.length > 0) {
        const matchedFromUrl = preferredVehicleId
          ? list.find((v) => String(v.id) === preferredVehicleId)
          : undefined
        const currentStillExists = vehicle
          ? list.find((v) => String(v.id) === String(vehicle.id))
          : undefined

        setVehicle(currentStillExists ?? matchedFromUrl ?? list[0])
      }

      setStep(3)
    } catch (e) { setError(getErrorMessage(e)) } finally { setBusy(false) }
  }

  function selectVehicle(v: Vehicle) {
    setVehicle(v)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('vehicleId', String(v.id))
      return next
    }, { replace: true })
  }

  async function onCreateVehicle(payload: VehiclePayload) {
    setBusy(true); setError('')
    try {
      const v = await createVehicle(payload)
      setVehicles((cur) => [...cur, v])
      selectVehicle(v)
      setAddingVehicle(false)
    } catch (e) { setError(getErrorMessage(e)) } finally { setBusy(false) }
  }

  async function confirm() {
    if (!carWash || !service || !vehicle || !slot) return
    setBusy(true); setError('')
    try {
      // o horário vai exatamente como o servidor ofereceu (com offset -03:00)
      await createBooking({ carWashId: carWash.id, serviceId: service.id, vehicleId: vehicle.id, dataHora: slot.inicio })
      setStep(5)
    } catch (e) {
      setError(getErrorMessage(e))
      setSlot(null)
      getAvailability(carWash.id, service.id, date).then((d) => setSlots(d.horarios)).catch(() => {})
    } finally { setBusy(false) }
  }

  return (
    <ClientLayout>
      <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Agendar</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Buscar lava-jato</h1>
      <p className="mt-1 text-sm text-slate-500">Escolha o lava-jato, o serviço, o veículo e o horário.</p>

      {step <= 4 && (
        <ol className="mt-6 flex items-center gap-2 text-xs font-semibold">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step > i + 1 ? 'bg-emerald-500 text-white' : step === i + 1 ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{step > i + 1 ? '✓' : i + 1}</span>
              <span className={`hidden sm:inline ${step === i + 1 ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
              {i < 3 && <span className={`h-0.5 flex-1 rounded ${step > i + 1 ? 'bg-cyan-500' : 'bg-slate-200'}`} />}
            </li>
          ))}
        </ol>
      )}

      {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mt-6">
        {step === 1 && (loading ? <p className="text-sm text-slate-500">Carregando lava-jatos...</p> : <>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, bairro ou cidade..." className={`${field} mb-5 sm:max-w-md`} aria-label="Buscar lava-jato" />
          {filtered.length === 0 ? <div className={`${panel} py-12 text-center text-sm text-slate-500`}>Nenhum lava-jato encontrado.</div> : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((c) => (
                <article key={c.id} className={`${panel} flex flex-col transition hover:border-cyan-300`}>
                  <h2 className="text-lg font-bold text-slate-900">{c.nome}</h2>
                  <div className="mt-1"> <RatingBadge nota={c.nota} total={c.totalAvaliacoes} /></div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{c.descricao || 'Conheça os serviços disponíveis.'}</p>
                  <p className="mt-3 text-sm text-slate-500">📍 {c.rua}, {c.numero} - {c.bairro}<br />{c.cidade}/{c.estado}</p>
                  <button disabled={busy} onClick={() => chooseCarWash(c)} className={`${primary} mt-5`}>Selecionar →</button>
                </article>
              ))}
            </div>
          )}
        </>)}

        {step === 2 && carWash && <>
          <button onClick={() => setStep(1)} className="mb-4 text-sm font-medium text-slate-500 hover:text-emerald-500">← Voltar aos lava-jatos</button>
          <h2 className="text-lg font-bold">{carWash.nome} · escolha o serviço</h2>
          {services.length === 0 ? <div className={`${panel} mt-4 py-10 text-center text-sm text-slate-500`}>Este lava-jato ainda não tem serviços disponíveis.</div> : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {services.map((s) => (
                <button key={s.id} onClick={() => setService(s)} className={`${panel} text-left transition ${service?.id === s.id ? 'border-cyan-500 ring-2 ring-cyan-300' : 'hover:border-cyan-1000'}`}>
                  <span className="flex items-start justify-between gap-2"><span className="font-bold text-slate-900">{s.nome}</span><span className="shrink-0 text-xs text-slate-500">◷ {minutesOf(s.duracaoMinutos)} min</span></span>
                  <span className="mt-1 block text-sm text-slate-500">{s.descricao || 'Serviço de lavagem automotiva.'}</span>
                  <span className="mt-3 block space-y-1 border-t border-slate-100 pt-3 text-sm">
                    {s.precos.map((p) => <span key={p.vehicleCategory} className="flex justify-between"><span className="text-slate-500">{p.vehicleCategory}</span><span className="font-semibold text-slate-900">{money(p.price)}</span></span>)}
                  </span>
                </button>
              ))}
            </div>
          )}
          {service && <div className="mt-6 flex justify-end"><button disabled={busy} onClick={toVehicle} className={primary}>Continuar →</button></div>}
        </>}

        {step === 3 && <>
          <button onClick={() => setStep(2)} className="mb-4 text-sm font-medium text-slate-500 hover:text-cyan-700">← Voltar aos serviços</button>
          <h2 className="text-lg font-bold">Escolha seu veículo</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {vehicles.map((v) => (
              <button key={v.id} onClick={() => selectVehicle(v)} className={`${panel} text-left transition ${vehicle?.id === v.id ? 'border-cyan-500 ring-2 ring-cyan-500/20' : 'hover:border-cyan-300'}`}>
                <span className="block font-bold text-slate-900">{v.brand} {v.model}</span>
                <span className="block text-sm text-slate-500">{v.year} · {v.category}{v.color ? ` · ${v.color}` : ''}</span>
              </button>
            ))}
          </div>
          {!addingVehicle && <button onClick={() => setAddingVehicle(true)} className="mt-4 text-sm font-semibold text-cyan-700 hover:underline">＋ Cadastrar outro veículo</button>}
          {addingVehicle && <div className="mt-4"><VehicleForm saving={busy} onSubmit={onCreateVehicle} /></div>}
          {vehicle && !addingVehicle && <div className="mt-6 flex justify-end"><button onClick={() => setStep(4)} className={primary}>Escolher data e horário →</button></div>}
        </>}

        {step === 4 && carWash && service && vehicle && <>
          <button onClick={() => setStep(3)} className="mb-4 text-sm font-medium text-slate-500 hover:text-cyan-700">← Voltar aos veículos</button>
          <div className={panel}>
            <label htmlFor="date" className="mb-1.5 block text-sm font-semibold text-slate-700">Data</label>
            <input id="date" type="date" min={todayBR()} max={todayBR(60)} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} sm:w-56`} />
            <p className="mb-2 mt-5 text-sm font-semibold text-slate-700">Horários livres</p>
            {loadingSlots ? <p className="text-sm text-slate-500">Buscando horários...</p> : slots.length === 0 ? <p className="text-sm text-slate-500">Nenhum horário livre neste dia. Tente outra data.</p> : (
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button key={s.inicio} onClick={() => setSlot(s)} className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${slot?.inicio === s.inicio ? 'border-cyan-600 bg-cyan-600 text-white' : 'border-slate-200 text-slate-700 hover:border-cyan-300'}`}>{s.hora}</button>
                ))}
              </div>
            )}
          </div>
          {slot && (
            <div className={`${panel} mt-5`}>
              <h3 className="font-bold">Resumo</h3>
              <p className="mt-2 text-sm text-slate-600">{carWash.nome} · {service.nome}</p>
              <p className="text-sm text-slate-600">{vehicle.brand} {vehicle.model}</p>
              <p className="text-sm text-slate-600">{date.split('-').reverse().join('/')} às {slot.hora} ({minutesOf(service.duracaoMinutos)} min)</p>
              <p className="mt-3 text-xl font-bold text-slate-900">{price !== undefined ? money(price) : 'Preço indisponível para esta categoria'}</p>
              <p className="mt-1 text-xs text-slate-400">O lava-jato precisa aceitar o pedido. O pagamento via Pix vem depois da aceitação.</p>
              <button disabled={busy || price === undefined} onClick={confirm} className={`${primary} mt-4`}>{busy ? 'Enviando...' : 'Confirmar agendamento'}</button>
            </div>
          )}
        </>}

        {step === 5 && (
          <div className={`${panel} text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">✓</div>
            <h2 className="mt-4 text-xl font-bold">Pedido enviado!</h2>
            <p className="mt-2 text-sm text-slate-500">{carWash?.nome} · {service?.nome} às {slot?.hora}.<br />Agora é só aguardar o lava-jato aceitar.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link to="/meus-agendamentos" className={primary}>Ver meus agendamentos</Link>
              <Link to="/" className="inline-flex items-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Voltar ao início</Link>
            </div>
          </div>
        )}
      </div>
    </ClientLayout>
  )
}