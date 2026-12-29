import { useCallback, useEffect, useState } from 'react'
import { api, getErrorMessage } from '../lib/api'
import { confirmPayment, denyPayment } from '../services/pix'

type Status = 'Pending' | 'Accepted' | 'Rejected' | 'Paid' | 'Completed' | 'Canceled'

interface OwnerBooking {
  id: string
  servicoNome: string
  veiculo: string
  dataHora: string
  duracaoMinutos: string | number // TimeSpan "00:30:00" ou número
  valor: number
  status: Status
  clienteNome: string
  pagamentoInformado?: boolean
}

const TZ = 'America/Sao_Paulo'
const INFO: Record<Status, { label: string; cls: string }> = {
  Pending: { label: 'Aguardando você', cls: 'bg-amber-50 text-amber-700' },
  Accepted: { label: 'Aceito · aguardando pagamento', cls: 'bg-cyan-50 text-cyan-700' },
  Rejected: { label: 'Recusado', cls: 'bg-red-50 text-red-700' },
  Paid: { label: 'Pago', cls: 'bg-emerald-50 text-emerald-700' },
  Completed: { label: 'Concluído', cls: 'bg-green-200 text-green-700' },
  Canceled: { label: 'Cancelado', cls: 'bg-slate-100 text-slate-500' },
}
const TABS: { label: string; match: (s: Status) => boolean }[] = [
  { label: 'Pendentes', match: (s) => s === 'Pending' },
  { label: 'Aceitos', match: (s) => s === 'Accepted' },
  { label: 'Pagos', match: (s) => s === 'Paid' },
  { label: 'Histórico', match: (s) => ['Completed', 'Rejected', 'Canceled'].includes(s) },
]

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
function minutes(d: string | number) {
  if (typeof d === 'number') return d
  const [h, m] = d.split(':').map(Number) // "00:30:00" ou "1.00:00:00"
  return (h || 0) * 60 + (m || 0)
}

const btn = 'inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60'

export default function Bookings() {
  const [tab, setTab] = useState(0)
  const [list, setList] = useState<OwnerBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data } = await api.get<OwnerBooking[]>('/api/carwashes/me/bookings')
    setList(data)
  }, [])

  useEffect(() => {
    load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [load])

  async function payment(b: OwnerBooking, action: 'confirm' | 'deny') {
    if (action === 'confirm' && !window.confirm('Confirmar que o Pix já caiu na sua conta? Isso garante o horário do cliente.')) return
    setError('')
    setBusy(b.id)
    try {
      await (action === 'confirm' ? confirmPayment(b.id) : denyPayment(b.id))
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function setStatus(b: OwnerBooking, status: Status) {
    if ((status === 'Rejected' || status === 'Canceled') && !window.confirm(status === 'Rejected' ? 'Recusar este pedido?' : 'Cancelar este agendamento?')) return
    setError('')
    setBusy(b.id)
    try {
      await api.patch(`/api/carwashes/me/bookings/${b.id}/status`, { status })
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const shown = list.filter((b) => TABS[tab].match(b.status))
  const pending = list.filter((b) => b.status === 'Pending').length

  return (
    <main className="mx-auto w-full max-w-5xl text-slate-900">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Gestão do negócio</p>
      <h1 className="text-3xl font-black tracking-tight text-slate-950">Agendamentos</h1>
      <p className="mt-2 text-sm text-slate-500">Aceite ou recuse os pedidos. Depois de aceito, o cliente paga via Pix direto na sua chave: confira no app do banco e clique em “Confirmar recebimento”.</p>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t, i) => (
          <button key={t.label} onClick={() => setTab(i)} className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === i ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t.label}{i === 0 && pending > 0 ? ` (${pending})` : ''}
          </button>
        ))}
      </div>

      {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="mt-6 space-y-3">
        {loading ? <p className="text-sm text-slate-500">Carregando...</p> : shown.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">Nenhum agendamento nesta aba.</div>
        ) : shown.map((b) => (
          <article key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold capitalize">{when(b.dataHora)} · {minutes(b.duracaoMinutos)} min</p>
                <p className="text-sm text-slate-600">{b.servicoNome} · {b.veiculo} · <strong className="text-slate-900">{money(b.valor)}</strong></p>
                <p className="mt-1 text-sm text-slate-500">Cliente: {b.clienteNome}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${b.status === 'Accepted' && b.pagamentoInformado ? 'bg-violet-50 text-violet-700' : INFO[b.status].cls}`}>{b.status === 'Accepted' && b.pagamentoInformado ? 'Cliente informou o pagamento' : INFO[b.status].label}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {b.status === 'Pending' && <>
                <button disabled={busy === b.id} onClick={() => setStatus(b, 'Accepted')} className={`${btn} bg-cyan-600 text-white hover:bg-cyan-700`}>Aceitar</button>
                <button disabled={busy === b.id} onClick={() => setStatus(b, 'Rejected')} className={`${btn} border border-red-200 text-red-600 hover:bg-red-50`}>Recusar</button>
              </>}
              {b.status === 'Accepted' && <>
                <button disabled={busy === b.id} onClick={() => payment(b, 'confirm')} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>Confirmar recebimento</button>
                {b.pagamentoInformado && <button disabled={busy === b.id} onClick={() => payment(b, 'deny')} className={`${btn} border border-slate-200 text-slate-700 hover:bg-slate-50`}>Não recebi</button>}
              </>}
              {b.status === 'Accepted' && <button disabled={busy === b.id} onClick={() => setStatus(b, 'Canceled')} className={`${btn} border border-red-200 text-red-600 hover:bg-red-50`}>Cancelar</button>}
              {b.status === 'Paid' && <button disabled={busy === b.id} onClick={() => setStatus(b, 'Completed')} className={`${btn} bg-cyan-600 text-white hover:bg-cyan-700`}>Marcar como concluído</button>}
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
