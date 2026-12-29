import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '../lib/api'
import { getPixKey, savePixKey, type PixKey, type PixKeyType } from '../services/pix'

const TYPES: { value: PixKeyType; label: string; placeholder: string }[] = [
  { value: 'Cpf', label: 'CPF', placeholder: '000.000.000-00' },
  { value: 'Cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
  { value: 'Email', label: 'E-mail', placeholder: 'financeiro@meulavajato.com' },
  { value: 'Telefone', label: 'Telefone', placeholder: '(11) 99999-9999' },
  { value: 'Aleatoria', label: 'Chave aleatória', placeholder: '123e4567-e89b-12d3-a456-426614174000' },
]

const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10'

export default function Payments() {
  const [current, setCurrent] = useState<PixKey | null>(null)
  const [tipo, setTipo] = useState<PixKeyType>('Cpf')
  const [chave, setChave] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => {
    getPixKey()
      .then((k) => { setCurrent(k); if (k.tipo) setTipo(k.tipo); if (k.chave) setChave(k.chave) })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(''); setOk(''); setSaving(true)
    try {
      const k = await savePixKey(tipo, chave)
      setCurrent(k)
      if (k.chave) setChave(k.chave)
      setOk('Chave Pix salva! Os clientes já podem pagar direto para você.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const placeholder = TYPES.find((t) => t.value === tipo)?.placeholder

  return (
    <main className="mx-auto w-full max-w-3xl text-slate-900">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Gestão do negócio</p>
      <h1 className="text-3xl font-black tracking-tight text-slate-950">Pagamentos</h1>
      <p className="mt-2 text-sm text-slate-500">Cadastre a chave Pix que vai receber os pagamentos. O cliente paga direto para você, sem taxas nem intermediários.</p>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {loading ? <p className="text-sm text-slate-500">Carregando...</p> : (
          <form onSubmit={onSubmit} className="space-y-4">
            {current?.configurada
              ? <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Chave Pix configurada. Você pode alterá-la abaixo.</p>
              : <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Sem chave Pix, os clientes não conseguem pagar pelo site.</p>}

            <div>
              <label htmlFor="tipo" className="mb-1.5 block text-sm font-semibold text-slate-700">Tipo de chave</label>
              <select id="tipo" className={field} value={tipo} onChange={(e) => setTipo(e.target.value as PixKeyType)}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="chave" className="mb-1.5 block text-sm font-semibold text-slate-700">Chave</label>
              <input id="chave" required maxLength={100} className={field} placeholder={placeholder} value={chave} onChange={(e) => setChave(e.target.value)} />
              <p className="mt-1 text-xs text-slate-400">O nome exibido ao cliente é o do seu lava-jato. Use uma chave de uma conta em nome do negócio ou sua.</p>
            </div>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {ok && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{ok}</div>}

            <button type="submit" disabled={saving} className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700 disabled:opacity-60">{saving ? 'Salvando...' : 'Salvar chave Pix'}</button>
          </form>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-sm text-slate-600 sm:p-6">
        <h2 className="font-bold text-slate-800">Como funciona</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Você aceita o pedido do cliente.</li>
          <li>O cliente paga o Pix (QR code ou copia e cola) e avisa que pagou.</li>
          <li>Você confere no app do seu banco e clica em <strong>Confirmar recebimento</strong> em Agendamentos.</li>
        </ol>
        <p className="mt-3 text-xs text-slate-500">Só confirme depois de ver o dinheiro na conta: o aviso do cliente não é prova de pagamento.</p>
      </section>
    </main>
  )
}
