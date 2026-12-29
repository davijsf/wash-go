import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { getErrorMessage } from '../lib/api'
import { getPixTransfer, informPayment, type PixTransfer as Transfer } from '../services/pix'

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

interface Props {
  bookingId: string
  onInformed: () => void
  onClose: () => void
}

/** Pagamento Pix direto para o lava-jato: QR code + copia e cola + botão "Já paguei". */
export default function PixTransfer({ bookingId, onInformed, onClose }: Props) {
  const [data, setData] = useState<Transfer | null>(null)
  const [qr, setQr] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPixTransfer(bookingId)
      .then(async (d) => {
        const img = await QRCode.toDataURL(d.copiaECola, { margin: 1, width: 360, errorCorrectionLevel: 'M' })
        if (!cancelled) { setData(d); setQr(img) }
      })
      .catch((e) => { if (!cancelled) setError(getErrorMessage(e)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [bookingId])

  async function copy() {
    if (!data) return
    try {
      await navigator.clipboard.writeText(data.copiaECola)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { setError('Não foi possível copiar. Selecione o código e copie manualmente.') }
  }

  async function informed() {
    setSending(true)
    setError('')
    try { await informPayment(bookingId); onInformed(); onClose() }
    catch (e) { setError(getErrorMessage(e)) }
    finally { setSending(false) }
  }

  return (
    <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-bold text-slate-900">Pagar com Pix</h3>
        <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-800" aria-label="Fechar">Fechar ✕</button>
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-3 text-sm text-slate-500">Gerando Pix...</p>}

      {data && (
        <div className="mt-3 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <img alt="QR code do Pix" className="mx-auto h-44 w-44 rounded-lg border border-slate-200 bg-white p-2" src={qr} />
          <div className="min-w-0">
            <p className="text-2xl font-black text-slate-900">{money(data.valor)}</p>
            <p className="mt-1 text-sm text-slate-600">Para <strong>{data.beneficiario}</strong> · chave {data.chaveMascarada}</p>
            <p className="mt-1 text-xs text-slate-500">Confira o nome do recebedor no app do banco antes de confirmar. O pagamento vai direto para o lava-jato.</p>
            <textarea readOnly value={data.copiaECola} rows={2} onFocus={(e) => e.currentTarget.select()} className="mt-3 w-full resize-none rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] text-slate-600" aria-label="Pix copia e cola" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={copy} className="rounded-xl border border-cyan-300 bg-white px-4 py-2.5 text-sm font-semibold text-cyan-700 hover:bg-cyan-50">{copied ? 'Copiado ✓' : 'Copiar código Pix'}</button>
              <button onClick={informed} disabled={sending} className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60">{sending ? 'Enviando...' : 'Já fiz o pagamento'}</button>
            </div>
            <p className="mt-2 text-xs text-slate-400">Depois de pagar, toque em “Já fiz o pagamento”. O lava-jato confirma o recebimento e seu horário fica garantido.</p>
          </div>
        </div>
      )}
    </div>
  )
}
