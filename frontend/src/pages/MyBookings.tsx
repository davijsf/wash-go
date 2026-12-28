import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })
function minutes(d: string | number) {
  if (typeof d === 'number') return d
  if (d.includes(':')) { const [h, m] = d.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
  return Number(d) || 0
}

export default function MyBookings() {
  const [list, setList] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setList((await getMyBookings()) as Booking[])
  }, [])

  useEffect(() => {
    load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [load])

  async function cancel(b: Booking) {
    if (!window.confirm('Cancelar este agendamento?')) return
    setError('')
    setBusy(b.id)
    try { await cancelBooking(b.id); await load() }
    catch (e) { setError(getErrorMessage(e)) }
    finally { setBusy(null) }
  }

  return (
    <ClientLayout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meus agendamentos</h1>
          <p className="mt-1 text-sm text-slate-500">Acompanhe seus serviços no WashGo.</p>
        </div>
        <Link to="/agendar" className="rounded-xl bg-cyan-600 px-5 py-3 text-center text-sm font-semibold text-white shadow-sm hover:bg-cyan-700">＋ Novo agendamento</Link>
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? <p className="text-sm text-slate-500">Carregando...</p> : list.length === 0 && !error ? (
        <div className={`${panel} flex flex-col items-center py-14 text-center`}><span className="text-4xl">▦</span><h2 className="mt-3 text-lg font-bold">Nenhum agendamento ainda</h2><p className="mt-1 max-w-sm text-sm text-slate-500">Encontre um lava-jato e reserve seu primeiro serviço.</p></div>
      ) : (
        <section className="space-y-4">
          {list.map((b) => {
            const st = STATUS[String(b.status)] ?? { label: String(b.status), cls: 'bg-slate-100 text-slate-500' }
            const canCancel = b.status === 'Pending' || b.status === 'Accepted'
            return (
              <article key={b.id} className={panel}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><h2 className="text-lg font-bold text-slate-900">{b.carWashNome}</h2><p className="text-sm text-slate-500">{b.servicoNome} · {b.veiculo}</p></div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-slate-400">Quando</dt><dd className="mt-0.5 font-medium capitalize text-slate-800">{when(b.dataHora)}</dd></div>
                  <div><dt className="text-xs text-slate-400">Duração</dt><dd className="mt-0.5 font-medium text-slate-800">{minutes(b.duracaoMinutos)} min</dd></div>
                  <div><dt className="text-xs text-slate-400">Valor</dt><dd className="mt-0.5 font-bold text-slate-900">{money(b.valor)}</dd></div>
                </dl>
                {canCancel && <div className="mt-4 border-t border-slate-100 pt-4"><button disabled={busy === b.id} onClick={() => cancel(b)} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">Cancelar agendamento</button></div>}
              </article>
            )
          })}
        </section>
      )}
    </ClientLayout>
  )
}
