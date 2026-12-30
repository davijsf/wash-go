import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ClientLayout from '../components/ClientLayout'
import ReviewForm from '../components/ReviewForm'
import { Stars } from '../components/Stars'
import { getErrorMessage } from '../lib/api'
import { getMyBookings } from '../services/booking'
import { getMyReviews, type Review } from '../services/reviews'

interface Booking { id: string; carWashNome: string; servicoNome: string; veiculo: string; dataHora: string; status: string; avaliacaoId?: string | null }

const TZ = 'America/Sao_Paulo'
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
const day = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: 'long', year: 'numeric' })

export default function MyReviews() {
  const [pending, setPending] = useState<Booking[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null) // bookingId ou reviewId com formulário aberto

  const load = useCallback(async () => {
    const [bookings, mine] = await Promise.all([getMyBookings() as Promise<Booking[]>, getMyReviews()])
    const reviewed = new Set(mine.map((r) => r.bookingId))
    setPending(bookings.filter((b) => b.status === 'Completed' && !reviewed.has(b.id)))
    setReviews(mine)
  }, [])

  useEffect(() => {
    load().catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [load])

  async function saved() { setOpen(null); try { await load() } catch (e) { setError(getErrorMessage(e)) } }

  return (
    <ClientLayout>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Avaliações</h1>
        <p className="mt-1 text-sm text-slate-500">Sua opinião ajuda outros motoristas a escolher bem.</p>
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? <p className="text-sm text-slate-500">Carregando...</p> : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-lg font-bold text-slate-900">Aguardando sua avaliação</h2>
            {pending.length === 0 ? (
              <div className={`${panel} text-center text-sm text-slate-500`}>Nenhum atendimento para avaliar agora. <Link to="/agendar" className="font-semibold text-cyan-700 hover:underline">Agendar uma lavagem</Link></div>
            ) : (
              <div className="space-y-3">
                {pending.map((b) => (
                  <article key={b.id} className={panel}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><p className="font-bold text-slate-900">{b.carWashNome}</p><p className="text-sm text-slate-500">{b.servicoNome} · {b.veiculo} · {day(b.dataHora)}</p></div>
                      {open !== b.id && <button onClick={() => setOpen(b.id)} className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700">Avaliar</button>}
                    </div>
                    {open === b.id && <ReviewForm bookingId={b.id} onSaved={saved} onCancel={() => setOpen(null)} />}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-slate-900">Minhas avaliações</h2>
            {reviews.length === 0 ? (
              <div className={`${panel} text-center text-sm text-slate-500`}>Você ainda não avaliou nenhum lava-jato.</div>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <article key={r.id} className={panel}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{r.carWashNome}</p>
                        <p className="text-sm text-slate-500">{r.servicoNome} · {day(r.criadoEm)}{r.atualizadoEm ? ' · editada' : ''}</p>
                        <div className="mt-2"><Stars value={r.nota} size="text-xl" /></div>
                        {r.comentario && <p className="mt-2 text-sm text-slate-700">{r.comentario}</p>}
                      </div>
                      {r.podeEditar && open !== r.id && <button onClick={() => setOpen(r.id)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Editar</button>}
                    </div>
                    {open === r.id && <ReviewForm review={r} onSaved={saved} onCancel={() => setOpen(null)} />}
                    {!r.podeEditar && <p className="mt-3 text-xs text-slate-400">O prazo de 7 dias para editar terminou.</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </ClientLayout>
  )
}
