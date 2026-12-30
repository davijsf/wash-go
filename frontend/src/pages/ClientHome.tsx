import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bike, CalendarDays, Car, Search, Truck } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import ClientLayout from '../components/ClientLayout'
import {
  getMyCars, getMyCity, getTopCarWashes, getUpcomingBookings,
  type BookingState, type MyCar, type MyCity, type TopCarWash, type UpcomingBooking,
} from '../lib/clientData'

const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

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
  branco: 'border-l-slate-300',
  prata: 'border-l-slate-300',
  cinza: 'border-l-slate-400',
  verde: 'border-l-emerald-600',
  amarelo: 'border-l-amber-400',
  laranja: 'border-l-orange-500',
  marrom: 'border-l-amber-800',
  rosa: 'border-l-pink-500'
}

const COLOR_DOT: Record<string, string> = {
  vermelho: 'bg-red-500',
  azul: 'bg-blue-600',
  preta: 'bg-slate-800',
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
  return COLOR_BORDER[(cor ?? '').toLowerCase().trim()] ?? 'border-l-cyan-600'
}

function colorDotClass(cor: string | null) {
  return COLOR_DOT[(cor ?? '').toLowerCase().trim()] ?? 'bg-cyan-600'
}

function getCategoryIcon(categoria: string) {
  if (categoria === 'Motorcycle') return Bike
  if (categoria === 'Pickup' || categoria === 'Van') return Truck
  return Car
}

const STATUS: Record<BookingState, { label: string; cls: string }> = {
  Pending: { label: 'Aguardando confirmação', cls: 'bg-amber-50 text-amber-700' },
  Accepted: { label: 'Aceito', cls: 'bg-cyan-50 text-cyan-700' },
  Paid: { label: 'Pago', cls: 'bg-emerald-50 text-emerald-700' },
}

function Skeleton({ h = 'h-24' }: { h?: string }) {
  return <div className={`${h} animate-pulse rounded-xl bg-slate-100`} />
}

function CardHeader({ title, subtitle, to, action }: { title: string; subtitle: string; to?: string; action?: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
      <div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-0.5 text-xs text-slate-400">{subtitle}</p></div>
      {to && <Link to={to} className="text-sm font-semibold text-cyan-700 hover:underline">{action}</Link>}
    </div>
  )
}

function Stars({ value }: { value: number }) {
  return <span className="text-amber-500" aria-label={`Nota ${value.toFixed(1)} de 5`}>{'★'.repeat(Math.round(value))}<span className="text-slate-300">{'★'.repeat(5 - Math.round(value))}</span></span>
}

function MyCarsCard({ cars, loading }: { cars: MyCar[]; loading: boolean }) {
  const [index, setIndex] = useState(0)
  const car = cars[Math.min(index, Math.max(cars.length - 1, 0))]
  const CategoryIcon = car ? getCategoryIcon(car.categoria) : Car

  return (
    <article className={`${panel} overflow-hidden`}>
      <CardHeader title="Meus carros" subtitle="A categoria define o preço dos serviços" to="/meus-carros" action="Ver garagem" />
      <div className="p-4 sm:p-5">
        {loading ? <Skeleton h="h-44" /> : !car ? (
          <div className="flex h-44 flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
              <Car size={24} />
            </div>
            <p className="mt-3 font-semibold text-slate-800">Nenhum carro cadastrado</p>
            <p className="mt-1 text-sm text-slate-500">Cadastre seu veículo para ver o preço de cada serviço.</p>
          </div>
        ) : (
          <>
            <div className={`rounded-2xl border border-l-4 border-slate-200 ${colorBorderClass(car.cor)} bg-slate-50/60 p-4 sm:p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
                  <CategoryIcon size={22} strokeWidth={1.8} />
                </div>
                <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                  {LABEL[car.categoria] ?? car.categoria}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">{car.marca} {car.modelo}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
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
                <Link
                  to={`/agendar?vehicleId=${car.id}`}
                  className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
                >
                  Agendar lavagem
                </Link>
              </div>
            </div>

            {cars.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {cars.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      i === index
                        ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                        : 'border-slate-200 text-slate-600 hover:border-cyan-300'
                    }`}
                  >
                    {c.modelo}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </article>
  )
}

function UpcomingCard({ items, loading }: { items: UpcomingBooking[]; loading: boolean }) {
  return (
    <article className={`${panel} overflow-hidden`}>
      <CardHeader title="Próximos agendamentos" subtitle="Seus horários marcados" to="/meus-agendamentos" action="Ver todos" />
      {loading ? <div className="space-y-3 p-5"><Skeleton h="h-16" /><Skeleton h="h-16" /></div> : items.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center px-6 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <CalendarDays size={22} />
          </span>
          <p className="mt-3 font-semibold text-slate-800">Nenhum agendamento futuro</p>
          <Link to="/agendar" className="mt-2 text-sm font-semibold text-cyan-700 hover:underline">Agendar agora</Link>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
              <div className="min-w-0"><p className="font-semibold text-slate-900">{b.servico} · {b.lavaJato}</p><p className="mt-0.5 text-sm capitalize text-slate-500">{when(b.inicio)} · {b.veiculo}</p></div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS[b.status].cls}`}>{STATUS[b.status].label}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

function TopCarWashesCard({ city, items, loading }: { city: MyCity | null; items: TopCarWash[]; loading: boolean }) {
  return (
    <article className={`${panel} overflow-hidden`}>
      <CardHeader title={city ? `Mais bem avaliados em ${city.cidade}` : 'Mais bem avaliados'} subtitle="Lava-jatos da sua cidade" to="/agendar" action="Ver mais" />
      {loading ? <div className="space-y-3 p-5"><Skeleton h="h-14" /><Skeleton h="h-14" /><Skeleton h="h-14" /></div> : items.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-slate-500">
          {city ? 'Ainda não há lava-jatos avaliados na sua cidade.' : 
        <>Informe sua cidade para ver os melhores perto de você. <Link 
        to="/meu-perfil" className="font-semibold text-cyan-700
        hover:underline">Ir para o perfil</Link></>}
        </p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {items.map((w, i) => (
            <li key={w.id}>
              <Link to="/agendar" className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-cyan-50/40 sm:px-6">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-sm font-bold text-cyan-700">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-slate-900">{w.nome}</span><span className="block truncate text-xs text-slate-500">{w.bairro}{w.precoMinimo !== null ? ` · a partir de ${money(w.precoMinimo)}` : ''}</span></span>
                <span className="text-right"><span className="block text-sm font-bold text-slate-900">{w.nota.toFixed(1)}</span><span className="text-xs"><Stars value={w.nota} /></span><span className="block text-[10px] text-slate-400">{w.avaliacoes} avaliações</span></span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}

export default function ClientHome() {
  const { user } = useAuth()
  const [cars, setCars] = useState<MyCar[]>([])
  const [bookings, setBookings] = useState<UpcomingBooking[]>([])
  const [city, setCity] = useState<MyCity | null>(null)
  const [top, setTop] = useState<TopCarWash[]>([])
  const [loadingCars, setLoadingCars] = useState(true)
  const [loadingBookings, setLoadingBookings] = useState(true)
  const [loadingTop, setLoadingTop] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyCars().then(setCars).catch(() => setError('Não foi possível carregar alguns dados.')).finally(() => setLoadingCars(false))
    getUpcomingBookings().then(setBookings).catch(() => setError('Não foi possível carregar alguns dados.')).finally(() => setLoadingBookings(false))
    getMyCity()
      .then(async (c) => {
        setCity(c)
        if (c) setTop(await getTopCarWashes(c))
      })
      .catch(() => setError('Não foi possível carregar alguns dados.'))
      .finally(() => setLoadingTop(false))
  }, [])

  return (
    <ClientLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-cyan-700">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Olá, {user?.nome?.split(' ')[0]}!</h1>
          <p className="mt-1 text-sm text-slate-500">Seu carro limpo está a poucos cliques.</p>
        </div>
      </div>

      <Link to="/agendar" className="group mb-8 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-cyan-600 to-cyan-500 p-5 text-white shadow-sm transition hover:from-cyan-700 hover:to-cyan-600 sm:p-6">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Search size={24} />
        </span>
        <span className="min-w-0 flex-1"><span className="block text-lg font-bold">Busca rápida</span><span className="block text-sm text-cyan-50">Encontre um lava-jato e agende em poucos passos</span></span>
        <ArrowRight size={24} className="transition group-hover:translate-x-1" />
      </Link>

      {error && <p role="alert" className="mb-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}

      <section className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <MyCarsCard cars={cars} loading={loadingCars} />
        <div className="space-y-5">
          <UpcomingCard items={bookings} loading={loadingBookings} />
          <TopCarWashesCard city={city} items={top} loading={loadingTop} />
        </div>
      </section>
      <p className="mt-8 text-center text-xs text-slate-400">WashGo · Área do cliente</p>
    </ClientLayout>
  )
}