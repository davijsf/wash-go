import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarDays, Clock, Plus, X } from 'lucide-react'
import ClientLayout from '../components/ClientLayout'
import { getErrorMessage } from '../lib/api'
import { cancelBooking, getMyBookings } from '../services/booking'

interface Booking {
  id: string
  carWashNome: string
  servicoNome: string
  veiculo: string
  dataHora: string
  duracaoMinutos: string | number
  valor: number
  status: string | number
}

const TZ = 'America/Sao_Paulo'
const TWO_DAYS_MS = 48 * 60 * 60 * 1000
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'

const STATUS: Record<string, { label: string; cls: string }> = {
  Pending: { label: 'Aguardando confirmação', cls: 'bg-amber-50 text-amber-700' },
  Accepted: { label: 'Aceito · aguardando pagamento', cls: 'bg-cyan-50 text-cyan-700' },
  Paid: { label: 'Pago', cls: 'bg-emerald-50 text-emerald-700' },
  Completed: { label: 'Concluído', cls: 'bg-slate-100 text-slate-600' },
  Rejected: { label: 'Recusado', cls: 'bg-red-50 text-red-700' },
  Canceled: { label: 'Cancelado', cls: 'bg-slate-100 text-slate-500' },
}

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const when = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    timeZone: TZ,
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

function minutes(d: string | number) {
  if (typeof d === 'number') return d
  if (d.includes(':')) {
    const [h, m] = d.split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }
  return Number(d) || 0
}

function isWithinCancellationWindow(iso: string) {
  const target = new Date(iso).getTime()
  if (Number.isNaN(target)) return false
  return target - Date.now() >= TWO_DAYS_MS
}

export default function MyBookings() {
  const [list, setList] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [targetBooking, setTargetBooking] = useState<Booking | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setList((await getMyBookings()) as Booking[])
  }, [])

  useEffect(() => {
    load()
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!targetBooking) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) setTargetBooking(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [targetBooking, busy])

  async function confirmCancel() {
    if (!targetBooking) return
    const bookingId = targetBooking.id
    setError('')
    setBusy(bookingId)
    try {
      await cancelBooking(bookingId)
      await load()
      setTargetBooking(null)
    } catch (e) {
      setError(getErrorMessage(e))
      setTargetBooking(null)
    } finally {
      setBusy(null)
    }
  }

  return (
    <ClientLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meus agendamentos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Acompanhe seus serviços no WashGo. Cancelamentos são permitidos até 2 dias antes do horário.
          </p>
        </div>
        <Link
          to="/agendar"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700"
        >
          <Plus size={18} />
          Novo agendamento
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando...</p>
      ) : list.length === 0 && !error ? (
        <div className={`${panel} flex flex-col items-center py-14 text-center`}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <CalendarDays size={22} />
          </span>
          <h2 className="mt-3 text-lg font-bold">Nenhum agendamento ainda</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Encontre um lava-jato e reserve seu primeiro serviço.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {list.map((b) => {
            const st = STATUS[String(b.status)] ?? { label: String(b.status), cls: 'bg-slate-100 text-slate-500' }
            const statusAllowed = b.status === 'Pending' || b.status === 'Accepted'
            const withinDeadline = isWithinCancellationWindow(b.dataHora)

            return (
              <article key={b.id} className={panel}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{b.carWashNome}</h2>
                    <p className="text-sm text-slate-500">
                      {b.servicoNome} · {b.veiculo}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-slate-400">Quando</dt>
                    <dd className="mt-0.5 font-medium capitalize text-slate-800">{when(b.dataHora)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Duração</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">{minutes(b.duracaoMinutos)} min</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Valor</dt>
                    <dd className="mt-0.5 font-bold text-slate-900">{money(b.valor)}</dd>
                  </div>
                </dl>

                {statusAllowed && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    {withinDeadline ? (
                      <button
                        type="button"
                        disabled={busy === b.id}
                        onClick={() => setTargetBooking(b)}
                        className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                      >
                        Cancelar agendamento
                      </button>
                    ) : (
                      <p className="inline-flex items-center gap-2 text-xs font-medium text-amber-700">
                        <Clock size={15} className="shrink-0" />
                        Cancelamento indisponível: prazo limite de 2 dias antes do horário encerrado.
                      </p>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </section>
      )}

      {targetBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          onClick={() => !busy && setTargetBooking(null)}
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
                  <h2 id="cancel-modal-title" className="text-lg font-bold text-slate-900">
                    Cancelar agendamento?
                  </h2>
                  <p className="text-xs text-slate-500">Esta ação não poderá ser desfeita.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy === targetBooking.id}
                onClick={() => setTargetBooking(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fechar modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">{targetBooking.carWashNome}</p>
              <p className="mt-0.5 text-slate-600">
                {targetBooking.servicoNome} · {targetBooking.veiculo}
              </p>
              <p className="mt-2 capitalize text-slate-500">{when(targetBooking.dataHora)}</p>
              <p className="mt-1 font-semibold text-slate-800">{money(targetBooking.valor)}</p>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={busy === targetBooking.id}
                onClick={() => setTargetBooking(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Manter horário
              </button>
              <button
                type="button"
                disabled={busy === targetBooking.id}
                onClick={confirmCancel}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
              >
                {busy === targetBooking.id ? 'Cancelando...' : 'Confirmar cancelamento'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ClientLayout>
  )
}