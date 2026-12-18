import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { api, getErrorMessage } from '../lib/api'
import { DIAS, UFS } from '../lib/constants'
import type { CarWash, SaveCarWashPayload } from '../types'

interface DiaState { dia: number; aberto: boolean; abertura: string; fechamento: string }
type Campos = {
  nome: string; descricao: string; telefone: string; rua: string; numero: string
  bairro: string; cidade: string; estado: string; cep: string
}
type Erros = Partial<Record<keyof Campos | 'horarios' | `dia${number}`, string>>

const camposVazios: Campos = {
  nome: '', descricao: '', telefone: '', rua: '', numero: '',
  bairro: '', cidade: '', estado: '', cep: '',
}
const diasIniciais = (): DiaState[] =>
  DIAS.map((d) => ({ dia: d.value, aberto: false, abertura: '08:00', fechamento: '18:00' }))

/* ---------- máscaras ---------- */
const soDigitos = (v: string) => v.replace(/\D/g, '')
const maskCep = (v: string) => {
  const d = soDigitos(v).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}
const maskTel = (v: string) => {
  const d = soDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/* ---------- validação ---------- */
function validar(c: Campos, dias: DiaState[]): Erros {
  const e: Erros = {}
  if (c.nome.trim().length < 2) e.nome = 'Informe o nome (mínimo 2 caracteres).'
  if (!c.rua.trim()) e.rua = 'Informe a rua.'
  if (!c.numero.trim()) e.numero = 'Informe o número.'
  if (!c.bairro.trim()) e.bairro = 'Informe o bairro.'
  if (!c.cidade.trim()) e.cidade = 'Informe a cidade.'
  if (!c.estado) e.estado = 'Selecione a UF.'
  if (c.cep && soDigitos(c.cep).length !== 8) e.cep = 'CEP deve ter 8 dígitos.'
  if (c.telefone && ![10, 11].includes(soDigitos(c.telefone).length))
    e.telefone = 'Telefone deve ter DDD + 8 ou 9 dígitos.'
  for (const d of dias.filter((x) => x.aberto)) {
    if (!d.abertura || !d.fechamento) e[`dia${d.dia}`] = 'Informe abertura e fechamento.'
    else if (d.abertura >= d.fechamento) e[`dia${d.dia}`] = 'O fechamento deve ser depois da abertura.'
  }
  return e
}

/** Converte o ValidationProblemDetails do ASP.NET ({ errors: { Nome: ["..."] } }) em erros por campo. */
function errosDoServidor(err: unknown): Erros {
  const out: Erros = {}
  if (!isAxiosError(err)) return out
  const errors = err.response?.data?.errors as Record<string, string[]> | undefined
  if (!errors) return out
  for (const [k, msgs] of Object.entries(errors)) {
    const m = /^horarios\[(\d+)\]/i.exec(k)
    const chave = m ? 'horarios' : k.charAt(0).toLowerCase() + k.slice(1)
    ;(out as Record<string, string>)[chave] ??= msgs[0]
  }
  return out
}

/* ---------- UI helpers ---------- */
const input =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:ring-4'
const ok = 'border-slate-300 focus:border-cyan-500 focus:ring-cyan-100'
const bad = 'border-red-400 focus:border-red-500 focus:ring-red-100'
const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'

function Field({ label, htmlFor, error, hint, children, className = '' }: {
  label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error
        ? <p id={`${htmlFor}-erro`} className="mt-1 text-xs font-medium text-red-600">{error}</p>
        : hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function CardHeader({ icon, title, subtitle, action }: { icon: string; title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg text-cyan-700">{icon}</span>
        <div>
          <h2 className="font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

function Toast({ type, message, onClose }: { type: 'success' | 'error'; message: string; onClose: () => void }) {
  useEffect(() => {
    if (type !== 'success') return
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [type, message, onClose])
  const style = type === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-red-200 bg-red-50 text-red-800'
  return (
    <div role={type === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${style}`}>
      <span className="font-bold">{type === 'success' ? '✓' : '!'}</span>
      <p className="flex-1">{message}</p>
      <button type="button" onClick={onClose} aria-label="Fechar" className="opacity-60 hover:opacity-100">✕</button>
    </div>
  )
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-cyan-600' : 'bg-slate-300'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

/* ---------- página ---------- */
export default function MyCarWash() {
  const [campos, setCampos] = useState<Campos>(camposVazios)
  const [dias, setDias] = useState<DiaState[]>(diasIniciais)
  const [original, setOriginal] = useState(() => JSON.stringify({ campos: camposVazios, dias: diasIniciais() }))
  const [erros, setErros] = useState<Erros>({})
  const [tocados, setTocados] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [jaCadastrado, setJaCadastrado] = useState(false)
  const [saving, setSaving] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const ultimoCep = useRef('')

  const dirty = useMemo(() => JSON.stringify({ campos, dias }) !== original, [campos, dias, original])

  function aplicar(data: CarWash) {
    const novosCampos: Campos = {
      nome: data.nome, descricao: data.descricao ?? '', telefone: data.telefone ? maskTel(data.telefone) : '',
      rua: data.rua, numero: data.numero, bairro: data.bairro, cidade: data.cidade,
      estado: data.estado, cep: data.cep ? maskCep(data.cep) : '',
    }
    const novosDias = diasIniciais().map((d) => {
      const h = data.horarios.find((x) => x.diaSemana === d.dia)
      return h ? { ...d, aberto: true, abertura: h.abertura, fechamento: h.fechamento } : d
    })
    setCampos(novosCampos)
    setDias(novosDias)
    setOriginal(JSON.stringify({ campos: novosCampos, dias: novosDias }))
    ultimoCep.current = soDigitos(novosCampos.cep)
    setErros({})
    setTocados(new Set())
  }

  useEffect(() => {
    api.get<CarWash>('/api/carwashes/me')
      .then(({ data }) => { aplicar(data); setJaCadastrado(true) })
      .catch((err) => {
        if (!(isAxiosError(err) && err.response?.status === 404))
          setToast({ type: 'error', message: getErrorMessage(err) })
      })
      .finally(() => setLoading(false))
  }, [])

  // Aviso ao fechar/recarregar a aba com alterações pendentes
  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  // Revalida em tempo real só os campos já tocados
  useEffect(() => {
    const todos = validar(campos, dias)
    setErros((atual) => {
      const next: Erros = {}
      for (const k of Object.keys(todos)) {
        if (tocados.has(k) || atual[k as keyof Erros]) next[k as keyof Erros] = todos[k as keyof Erros]
      }
      return next
    })
  }, [campos, dias, tocados])

  const tocar = (k: string) => setTocados((s) => (s.has(k) ? s : new Set(s).add(k)))

  function setCampo<K extends keyof Campos>(k: K, v: string) {
    setCampos((c) => ({ ...c, [k]: v }))
  }
  function setDia(dia: number, patch: Partial<DiaState>) {
    setDias((l) => l.map((d) => (d.dia === dia ? { ...d, ...patch } : d)))
  }
  function repetirSegunda() {
    setDias((l) => {
      const seg = l.find((d) => d.dia === 1)!
      return l.map((d) => d.dia >= 2 && d.dia <= 5
        ? { ...d, aberto: seg.aberto, abertura: seg.abertura, fechamento: seg.fechamento } : d)
    })
  }

  async function buscarCep(valor: string) {
    const d = soDigitos(valor)
    if (d.length !== 8 || d === ultimoCep.current) return
    ultimoCep.current = d
    setBuscandoCep(true)
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`)
      const j = await r.json()
      if (j.erro) { setErros((e) => ({ ...e, cep: 'CEP não encontrado.' })); return }
      setCampos((c) => ({
        ...c,
        rua: c.rua || j.logradouro || '',
        bairro: c.bairro || j.bairro || '',
        cidade: j.localidade || c.cidade,
        estado: UFS.includes(j.uf) ? j.uf : c.estado,
      }))
    } catch { /* falha de rede: o usuário preenche manualmente */ }
    finally { setBuscandoCep(false) }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const todos = validar(campos, dias)
    setTocados(new Set([...Object.keys(camposVazios), ...dias.map((d) => `dia${d.dia}`)]))
    setErros(todos)
    if (Object.keys(todos).length) {
      setToast({ type: 'error', message: 'Corrija os campos destacados antes de salvar.' })
      return
    }
    const payload: SaveCarWashPayload = {
      ...campos,
      horarios: dias.filter((d) => d.aberto)
        .map((d) => ({ diaSemana: d.dia, abertura: d.abertura, fechamento: d.fechamento })),
    }
    setSaving(true)
    try {
      const { data } = await api.put<CarWash>('/api/carwashes/me', payload)
      aplicar(data)
      setJaCadastrado(true)
      setToast({ type: 'success', message: 'Lava-jato salvo com sucesso!' })
    } catch (err) {
      const doServidor = errosDoServidor(err)
      if (Object.keys(doServidor).length) setErros((x) => ({ ...x, ...doServidor }))
      setToast({ type: 'error', message: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  function descartar() {
    const { campos: c, dias: d } = JSON.parse(original) as { campos: Campos; dias: DiaState[] }
    setCampos(c); setDias(d); setErros({}); setTocados(new Set())
  }

  if (loading) {
    return (
      <div className="w-full max-w-3xl animate-pulse space-y-5">
        <div className="h-8 w-48 rounded-lg bg-slate-200" />
        {[0, 1, 2].map((i) => <div key={i} className="h-48 rounded-2xl bg-slate-200" />)}
      </div>
    )
  }

  const cls = (k: keyof Erros) => `${input} ${erros[k] ? bad : ok}`
  const aria = (k: keyof Erros) => ({
    'aria-invalid': !!erros[k], 'aria-describedby': erros[k] ? `${k}-erro` : undefined,
    onBlur: () => tocar(k),
  })

  return (
    <main className="w-full max-w-3xl pb-8 text-slate-900">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-sm font-medium text-cyan-700 hover:underline">← Voltar ao painel</Link>
        <Link to="/servicos" className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700">
          Gerenciar serviços →
        </Link>
      </div>

      <header className="mb-6 mt-4 flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Meu lava-jato</h1>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
          jaCadastrado ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {jaCadastrado ? 'Cadastrado' : 'Pendente'}
        </span>
      </header>
      <p className="-mt-4 mb-6 text-sm text-slate-500">
        {jaCadastrado
          ? 'Atualize os dados do seu negócio e os horários de atendimento.'
          : 'Cadastre seu lava-jato para começar a receber agendamentos.'}
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <section className={card}>
          <CardHeader icon="✦" title="Dados do negócio" subtitle="Como os clientes vão te encontrar" />
          <div className="space-y-4">
            <Field label="Nome do lava-jato" htmlFor="nome" error={erros.nome}>
              <input id="nome" maxLength={120} className={cls('nome')} {...aria('nome')}
                value={campos.nome} onChange={(e) => setCampo('nome', e.target.value)} />
            </Field>
            <Field label="Descrição (opcional)" htmlFor="descricao" hint={`${campos.descricao.length}/1000`}>
              <textarea id="descricao" rows={3} maxLength={1000} className={`${input} ${ok}`}
                value={campos.descricao} onChange={(e) => setCampo('descricao', e.target.value)} />
            </Field>
            <Field label="Telefone / WhatsApp (opcional)" htmlFor="telefone" error={erros.telefone}>
              <input id="telefone" type="tel" inputMode="tel" placeholder="(11) 91234-5678"
                className={cls('telefone')} {...aria('telefone')}
                value={campos.telefone} onChange={(e) => setCampo('telefone', maskTel(e.target.value))} />
            </Field>
          </div>
        </section>

        <section className={card}>
          <CardHeader icon="⌖" title="Endereço" subtitle="Digite o CEP para preencher automaticamente" />
          <div className="grid grid-cols-6 gap-4">
            <Field className="col-span-6 sm:col-span-2" label="CEP (opcional)" htmlFor="cep" error={erros.cep}
              hint={buscandoCep ? 'Buscando endereço…' : undefined}>
              <input id="cep" inputMode="numeric" placeholder="00000-000" className={cls('cep')}
                {...aria('cep')} value={campos.cep}
                onBlur={() => { tocar('cep'); buscarCep(campos.cep) }}
                onChange={(e) => {
                  const v = maskCep(e.target.value)
                  setCampo('cep', v)
                  if (soDigitos(v).length === 8) buscarCep(v)
                }} />
            </Field>
            <Field className="col-span-6 sm:col-span-3" label="Rua" htmlFor="rua" error={erros.rua}>
              <input id="rua" maxLength={150} className={cls('rua')} {...aria('rua')}
                value={campos.rua} onChange={(e) => setCampo('rua', e.target.value)} />
            </Field>
            <Field className="col-span-6 sm:col-span-1" label="Nº" htmlFor="numero" error={erros.numero}>
              <input id="numero" maxLength={20} className={cls('numero')} {...aria('numero')}
                value={campos.numero} onChange={(e) => setCampo('numero', e.target.value)} />
            </Field>
            <Field className="col-span-6 sm:col-span-2" label="Bairro" htmlFor="bairro" error={erros.bairro}>
              <input id="bairro" maxLength={100} className={cls('bairro')} {...aria('bairro')}
                value={campos.bairro} onChange={(e) => setCampo('bairro', e.target.value)} />
            </Field>
            <Field className="col-span-4" label="Cidade" htmlFor="cidade" error={erros.cidade}>
              <input id="cidade" maxLength={100} className={cls('cidade')} {...aria('cidade')}
                value={campos.cidade} onChange={(e) => setCampo('cidade', e.target.value)} />
            </Field>
            <Field className="col-span-2" label="UF" htmlFor="estado" error={erros.estado}>
              <select id="estado" className={cls('estado')} {...aria('estado')}
                value={campos.estado} onChange={(e) => setCampo('estado', e.target.value)}>
                <option value="">--</option>
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </Field>
          </div>
        </section>

        <section className={card}>
          <CardHeader icon="◷" title="Horário de funcionamento" subtitle="Ative apenas os dias em que você atende"
            action={
              <button type="button" onClick={repetirSegunda}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700">
                Repetir seg → sex
              </button>
            } />
          <ul className="divide-y divide-slate-100">
            {dias.map((d) => {
              const label = DIAS.find((x) => x.value === d.dia)!.label
              const key = `dia${d.dia}` as const
              return (
                <li key={d.dia} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex w-40 items-center gap-3">
                      <Switch checked={d.aberto} label={`${label}: aberto`} onChange={(v) => setDia(d.dia, { aberto: v })} />
                      <span className={`text-sm font-medium ${d.aberto ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
                    </div>
                    {d.aberto ? (
                      <div className="flex items-center gap-2">
                        <input type="time" aria-label={`${label}: abertura`} onBlur={() => tocar(key)}
                          className={`${input} w-32 ${erros[key] ? bad : ok}`}
                          value={d.abertura} onChange={(e) => setDia(d.dia, { abertura: e.target.value })} />
                        <span className="text-sm text-slate-400">às</span>
                        <input type="time" aria-label={`${label}: fechamento`} onBlur={() => tocar(key)}
                          className={`${input} w-32 ${erros[key] ? bad : ok}`}
                          value={d.fechamento} onChange={(e) => setDia(d.dia, { fechamento: e.target.value })} />
                      </div>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Fechado</span>
                    )}
                  </div>
                  {erros[key] && <p className="mt-1.5 text-xs font-medium text-red-600">{erros[key]}</p>}
                </li>
              )
            })}
          </ul>
          {erros.horarios && <p className="mt-2 text-xs font-medium text-red-600">{erros.horarios}</p>}
        </section>

        {/* Ações do formulário */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className={`flex items-center gap-2 text-sm ${dirty ? 'font-medium text-amber-700' : 'text-slate-400'}`}>
            <span className={`h-2 w-2 rounded-full ${dirty ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {dirty ? 'Você tem alterações não salvas' : 'Tudo salvo'}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <button type="button" onClick={descartar} disabled={saving}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">
                Descartar
              </button>
            )}
            <button type="submit" disabled={saving || (jaCadastrado && !dirty)}
              className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? 'Salvando…' : jaCadastrado ? 'Salvar alterações' : 'Cadastrar lava-jato'}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}