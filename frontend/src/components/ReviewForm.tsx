import { useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '../lib/api'
import { createReview, updateReview, type Review } from '../services/reviews'
import { StarInput } from '../components/Stars'

interface Props {
  /** Criar: informe bookingId. Editar: informe review. */
  bookingId?: string
  review?: Review
  onSaved: (r: Review) => void
  onCancel: () => void
}

export default function ReviewForm({ bookingId, review, onSaved, onCancel }: Props) {
  const [nota, setNota] = useState(review?.nota ?? 0)
  const [comentario, setComentario] = useState(review?.comentario ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (nota < 1) { setError('Escolha uma nota de 1 a 5 estrelas.'); return }
    setError(''); setSaving(true)
    try {
      const saved = review
        ? await updateReview(review.id, { nota, comentario })
        : await createReview({ bookingId: bookingId!, nota, comentario })
      onSaved(saved)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5">
      <p className="mb-2 text-sm font-bold text-slate-900">{review ? 'Editar avaliação' : 'Como foi o atendimento?'}</p>
      <StarInput value={nota} onChange={setNota} />
      <label htmlFor={`c-${bookingId ?? review?.id}`} className="mt-4 block text-sm font-semibold text-slate-700">Comentário <span className="font-normal text-slate-400">(opcional)</span></label>
      <textarea
        id={`c-${bookingId ?? review?.id}`} value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} rows={3}
        placeholder="Conte como foi: qualidade da lavagem, atendimento, pontualidade..."
        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
      />
      <p className="mt-1 text-right text-xs text-slate-400">{comentario.length}/500</p>
      {error && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={saving} className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60">{saving ? 'Enviando...' : review ? 'Salvar alterações' : 'Enviar avaliação'}</button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancelar</button>
      </div>
    </form>
  )
}
