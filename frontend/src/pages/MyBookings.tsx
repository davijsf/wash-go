import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays, Clock, CarFront, MapPin, RefreshCw, Droplets, AlertCircle,
} from 'lucide-react'
import { cancelBooking, getMyBookings } from '../services/booking'
import ClientLayout from '../components/ClientLayout'

interface Booking {
  id: string
  carWashId: string
  carWashNome: string
  serviceId: string
  servicoNome: string
  vehicleId: number
  veiculo: string
  categoriaVeiculo: string | number
  dataHora: string
  duracaoMinutos: string | number
  valor: number
  status: string | number
  clientId: string
  clienteNome: string
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
}
function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}
function formatPrice(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
function formatDuration(duration: string | number) {
  if (typeof duration === 'number') return `${duration} min`
  if (duration.includes(':')) {
    const [hours, minutes] = duration.split(':').map(Number)
    const totalMinutes = hours * 60 + minutes
    if (hours > 0) return `${hours}h${minutes > 0 ? ` ${minutes}min` : ''}`
    return `${totalMinutes} min`
  }
  return `${duration} min`
}
function getStatus(status: string | number) {
  switch (String(status).toLowerCase()) {
    case 'pending': return { label: 'Pendente', className: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'accepted': return { label: 'Aceito', className: 'bg-blue-50 text-blue-700 border-blue-200' }
    case 'paid': return { label: 'Pago', className: 'bg-violet-50 text-violet-700 border-violet-200' }
    case 'completed': return { label: 'Concluído', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    case 'cancelled':
    case 'canceled': return { label: 'Cancelado', className: 'bg-red-50 text-red-700 border-red-200' }
    case 'rejected': return { label: 'Recusado', className: 'bg-red-50 text-red-700 border-red-200' }
    default: return { label: `Status ${status}`, className: 'bg-slate-100 text-slate-600 border-slate-200' }
  }
}

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  async function loadBookings() {
    try {
      setLoading(true)
      setError('')
      const response = await getMyBookings()
      setBookings(response as Booking[])
    } catch {
      setError('Não foi possível carregar seus agendamentos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadBookings() }, [])

  async function handleCancel(id: string) {
    if (!window.confirm('Cancelar este agendamento?')) return
    try {
      setCancellingId(id)
      await cancelBooking(id)
      await loadBookings()
    } catch {
      setError('Não foi possível cancelar o agendamento.')
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <ClientLayout>
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><CalendarDays size={24} /></div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Meus agendamentos</h1>
              <p className="text-sm text-slate-500">Acompanhe seus serviços no WashGo.</p>
            </div>
          </div>
        </header>

        {loading && <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 shadow-sm"><RefreshCw className="mb-4 animate-spin text-cyan-600" size={28} /><p className="text-slate-500">Carregando seus agendamentos...</p></div>}

        {!loading && error && <div className="rounded-2xl border border-red-200 bg-red-50 p-6"><div className="flex items-center gap-3 text-red-700"><AlertCircle size={22} /><p>{error}</p></div><button onClick={loadBookings} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-red-100"><RefreshCw size={16} />Tentar novamente</button></div>}

        {!loading && !error && bookings.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-50 text-cyan-700"><CalendarDays size={30} /></div><h2 className="text-xl font-semibold text-slate-900">Nenhum agendamento encontrado</h2><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">Você ainda não possui agendamentos. Que tal encontrar um lava-jato e reservar seu primeiro serviço?</p><Link to="/agendar" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700"><Droplets size={18} />Agendar serviço</Link></div>}

        {!loading && !error && bookings.length > 0 && <div className="space-y-5">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-500">{bookings.length} {bookings.length === 1 ? 'agendamento encontrado' : 'agendamentos encontrados'}</p><button onClick={loadBookings} className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-cyan-700"><RefreshCw size={15} />Atualizar</button></div>
          {bookings.map((booking) => {
            const status = getStatus(booking.status)
            const canCancel = status.label === 'Pendente' || status.label === 'Aceito'
            return <article key={booking.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
                <div><p className="text-xs font-medium uppercase tracking-wider text-slate-400">Lava-jato</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{booking.carWashNome}</h2><p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><Droplets size={15} className="text-cyan-600" />{booking.servicoNome}</p></div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <div className="flex items-start gap-3"><CalendarDays size={19} className="mt-0.5 shrink-0 text-cyan-600" /><div><p className="text-xs text-slate-400">Data</p><p className="mt-1 text-sm font-medium capitalize text-slate-800">{formatDate(booking.dataHora)}</p></div></div>
                <div className="flex items-start gap-3"><Clock size={19} className="mt-0.5 shrink-0 text-cyan-600" /><div><p className="text-xs text-slate-400">Horário e duração</p><p className="mt-1 text-sm font-medium text-slate-800">{formatTime(booking.dataHora)} · {formatDuration(booking.duracaoMinutos)}</p></div></div>
                <div className="flex items-start gap-3"><CarFront size={19} className="mt-0.5 shrink-0 text-cyan-600" /><div><p className="text-xs text-slate-400">Veículo</p><p className="mt-1 text-sm font-medium text-slate-800">{booking.veiculo}</p></div></div>
                <div className="flex items-start gap-3"><MapPin size={19} className="mt-0.5 shrink-0 text-cyan-600" /><div><p className="text-xs text-slate-400">Reserva</p><p className="mt-1 text-sm font-medium text-slate-800">#{booking.id.slice(0, 8).toUpperCase()}</p></div></div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-4"><span className="text-sm text-slate-500">Valor do serviço</span><span className="text-lg font-bold text-cyan-700">{formatPrice(booking.valor)}</span></div>
              {canCancel && <div className="border-t border-slate-100 px-5 py-4"><button disabled={cancellingId === booking.id} onClick={() => handleCancel(booking.id)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">{cancellingId === booking.id ? 'Cancelando...' : 'Cancelar agendamento'}</button></div>}
            </article>
          })}
        </div>}
      </div>
    </ClientLayout>
  )
}
