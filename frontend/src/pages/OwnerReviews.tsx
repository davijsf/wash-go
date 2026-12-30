import { useEffect, useState } from 'react'
import { Stars } from '../components/Stars'
import { getErrorMessage } from '../lib/api'
import { getOwnerReviews, type CarWashReviews } from '../services/reviews'

const day = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'short', year: 'numeric' })

/** Página do dono (usar dentro de <OwnerLayout>). */
export default function OwnerReviews() {
  const [data, setData] = useState<CarWashReviews | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getOwnerReviews().then(setData).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false))
  }, [])

  const max = Math.max(1, ...(data?.distribuicao ?? [0]))

  return (
    <main className="mx-auto w-full max-w-4xl text-slate-900">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Gestão do negócio</p>
      <h1 className="text-3xl font-black tracking-tight text-slate-950">Avaliações</h1>
      <p className="mt-2 text-sm text-slate-500">O que os clientes dizem sobre o seu lava-jato.</p>

      {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading && <p className="mt-6 text-sm text-slate-500">Carregando...</p>}

      {data && (
        <>
          <section className="mt-6 grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[auto_1fr] sm:p-6">
            <div className="text-center sm:pr-8">
              <p className="text-5xl font-black">{data.total ? data.media.toFixed(1).replace('.', ',') : '—'}</p>
              <div className="mt-1"><Stars value={data.media} size="text-xl" /></div>
              <p className="mt-1 text-xs text-slate-400">{data.total} {data.total === 1 ? 'avaliação' : 'avaliações'}</p>
            </div>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="w-6 text-right">{n} ★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(data.distribuicao[n - 1] / max) * 100}%` }} /></span>
                  <span className="w-6">{data.distribuicao[n - 1]}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-5 space-y-3">
            {data.avaliacoes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Ainda não há avaliações. Elas aparecem aqui depois que os clientes avaliarem atendimentos concluídos.</div>
            ) : data.avaliacoes.map((r) => (
              <article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3"><Stars value={r.nota} size="text-lg" /><span className="text-sm font-semibold">{r.clienteNome}</span></div>
                  <span className="text-xs text-slate-400">{r.servicoNome} · {day(r.criadoEm)}</span>
                </div>
                {r.comentario && <p className="mt-2 text-sm text-slate-700">{r.comentario}</p>}
              </article>
            ))}
          </section>
        </>
      )}
    </main>
  )
}
