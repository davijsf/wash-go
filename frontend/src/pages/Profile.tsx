import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import ClientLayout from '../components/ClientLayout'
import { getErrorMessage } from '../lib/api'
import { getProfile, updateProfile } from '../services/profile'

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10'

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export default function Profile() {
  const { refreshUser } = useAuth()
  const [email, setEmail] = useState('')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => {
    getProfile()
      .then((p) => { setEmail(p.email); setNome(p.nome); setTelefone(maskPhone(p.telefone ?? '')); setCidade(p.cidade ?? ''); setEstado(p.estado ?? '') })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(''); setOk(''); setSaving(true)
    try {
      await updateProfile({ nome, telefone, cidade, estado })
      await refreshUser()
      setOk('Perfil atualizado!')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ClientLayout>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Área do cliente</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meu perfil</h1>
        <p className="mt-1 text-sm text-slate-500">Sua cidade mostra os lava-jatos mais bem avaliados perto de você.</p>
      </div>

      <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {loading ? <p className="text-sm text-slate-500">Carregando...</p> : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="nome" className="mb-1.5 block text-sm font-semibold text-slate-700">Nome</label>
              <input id="nome" required minLength={2} maxLength={80} className={field} value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">E-mail</label>
              <input id="email" disabled className={`${field} bg-slate-50 text-slate-500`} value={email} />
            </div>
            <div>
              <label htmlFor="tel" className="mb-1.5 block text-sm font-semibold text-slate-700">Telefone</label>
              <input id="tel" inputMode="tel" placeholder="(11) 99999-9999" className={field} value={telefone} onChange={(e) => setTelefone(maskPhone(e.target.value))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <div>
                <label htmlFor="cidade" className="mb-1.5 block text-sm font-semibold text-slate-700">Cidade</label>
                <input id="cidade" maxLength={80} placeholder="Ex.: Campinas" className={field} value={cidade} onChange={(e) => setCidade(e.target.value)} />
              </div>
              <div>
                <label htmlFor="uf" className="mb-1.5 block text-sm font-semibold text-slate-700">Estado</label>
                <select id="uf" className={field} value={estado} onChange={(e) => setEstado(e.target.value)}>
                  <option value="">—</option>
                  {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {ok && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{ok}</div>}
            <button type="submit" disabled={saving} className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-700 disabled:opacity-60">{saving ? 'Salvando...' : 'Salvar alterações'}</button>
          </form>
        )}
      </section>
    </ClientLayout>
  )
}
