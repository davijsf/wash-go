import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { api, getErrorMessage } from '../lib/api'
import { DIAS, UFS } from '../lib/constants'
import type { CarWash, SaveCarWashPayload } from '../types'
import { buttonClass, inputClass } from './AuthLayout'

interface DiaState {
  dia: number
  aberto: boolean
  abertura: string
  fechamento: string
}

const camposVazios = {
  nome: '', descricao: '', telefone: '', rua: '', numero: '',
  bairro: '', cidade: '', estado: '', cep: '',
}

const diasIniciais = (): DiaState[] =>
  DIAS.map((d) => ({ dia: d.value, aberto: false, abertura: '07:00', fechamento: '17:00' }))

const labelClass = 'mb-1 block text-sm text-slate-300'
const cardClass = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-6'

export default function MyCarWash() {
  const [campos, setCampos] = useState(camposVazios)
  const [dias, setDias] = useState<DiaState[]>(diasIniciais)
  const [loading, setLoading] = useState(true)
  const [jaCadastrado, setJaCadastrado] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function preencher(data: CarWash) {
    setCampos({
      nome: data.nome,
      descricao: data.descricao ?? '',
      telefone: data.telefone ?? '',
      rua: data.rua,
      numero: data.numero,
      bairro: data.bairro,
      cidade: data.cidade,
      estado: data.estado,
      cep: data.cep ?? '',
    })
    setDias(
      diasIniciais().map((d) => {
        const h = data.horarios.find((x) => x.diaSemana === d.dia)
        return h ? { ...d, aberto: true, abertura: h.abertura, fechamento: h.fechamento } : d
      }),
    )
  }

  useEffect(() => {
    api
      .get<CarWash>('/api/carwashes/me')
      .then(({ data }) => {
        preencher(data)
        setJaCadastrado(true)
      })
      .catch((err) => {
        // 404 = ainda não cadastrou: mostra o formulário vazio
        if (!(isAxiosError(err) && err.response?.status === 404)) setError(getErrorMessage(err))
      })
      .finally(() => setLoading(false))
  }, [])

  function setCampo(nome: keyof typeof camposVazios, valor: string) {
    setSuccess('')
    setCampos((c) => ({ ...c, [nome]: valor }))
  }

  function setDia(dia: number, patch: Partial<DiaState>) {
    setSuccess('')
    setDias((lista) => lista.map((d) => (d.dia === dia ? { ...d, ...patch } : d)))
  }

  /** Copia o horário da segunda-feira para terça a sexta. */
  function repetirSegunda() {
    setSuccess('')
    setDias((lista) => {
      const segunda = lista.find((d) => d.dia === 1)!
      return lista.map((d) =>
        d.dia >= 2 && d.dia <= 5
          ? { ...d, aberto: segunda.aberto, abertura: segunda.abertura, fechamento: segunda.fechamento }
          : d,
      )
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    const abertos = dias.filter((d) => d.aberto)
    for (const d of abertos) {
      const nome = DIAS.find((x) => x.value === d.dia)!.label
      if (!d.abertura || !d.fechamento) return setError(`${nome}: informe abertura e fechamento.`)
      if (d.abertura >= d.fechamento) return setError(`${nome}: o fechamento deve ser depois da abertura.`)
    }

    const payload: SaveCarWashPayload = {
      ...campos,
      horarios: abertos.map((d) => ({ diaSemana: d.dia, abertura: d.abertura, fechamento: d.fechamento })),
    }

    setSaving(true)
    try {
      const { data } = await api.put<CarWash>('/api/carwashes/me', payload)
      preencher(data)
      setJaCadastrado(true)
      setSuccess('Lava-jato salvo com sucesso!')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="p-8 text-slate-400">Carregando...</p>

  return (
    <main className="w-full max-w-3xl text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3"><Link to="/" className="text-sm text-sky-600 hover:underline">← Voltar ao painel</Link><Link to="/servicos" className="rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Gerenciar serviços →</Link></div>
      <h1 className="mb-1 mt-3 text-2xl font-bold">Meu lava-jato</h1>
      <p className="mb-6 text-sm text-slate-400">
        {jaCadastrado
          ? 'Atualize os dados do seu negócio e os horários de atendimento.'
          : 'Cadastre seu lava-jato para começar a receber agendamentos.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className={cardClass}>
          <h2 className="mb-4 font-semibold">Dados do negócio</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="nome" className={labelClass}>Nome do lava-jato</label>
              <input id="nome" required minLength={2} maxLength={120} className={inputClass}
                value={campos.nome} onChange={(e) => setCampo('nome', e.target.value)} />
            </div>
            <div>
              <label htmlFor="descricao" className={labelClass}>Descrição (opcional)</label>
              <textarea id="descricao" rows={3} maxLength={1000} className={inputClass}
                value={campos.descricao} onChange={(e) => setCampo('descricao', e.target.value)} />
            </div>
            <div>
              <label htmlFor="telefone" className={labelClass}>Telefone / WhatsApp (opcional)</label>
              <input id="telefone" type="tel" maxLength={20} className={inputClass}
                value={campos.telefone} onChange={(e) => setCampo('telefone', e.target.value)} />
            </div>
          </div>
        </section>

        <section className={cardClass}>
          <h2 className="mb-4 font-semibold">Endereço</h2>
          <div className="grid grid-cols-6 gap-4">
            <div className="col-span-6 sm:col-span-4">
              <label htmlFor="rua" className={labelClass}>Rua</label>
              <input id="rua" required maxLength={150} className={inputClass}
                value={campos.rua} onChange={(e) => setCampo('rua', e.target.value)} />
            </div>
            <div className="col-span-6 sm:col-span-2">
              <label htmlFor="numero" className={labelClass}>Número</label>
              <input id="numero" required maxLength={20} className={inputClass}
                value={campos.numero} onChange={(e) => setCampo('numero', e.target.value)} />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <label htmlFor="bairro" className={labelClass}>Bairro</label>
              <input id="bairro" required maxLength={100} className={inputClass}
                value={campos.bairro} onChange={(e) => setCampo('bairro', e.target.value)} />
            </div>
            <div className="col-span-6 sm:col-span-3">
              <label htmlFor="cep" className={labelClass}>CEP (opcional)</label>
              <input id="cep" inputMode="numeric" maxLength={9} placeholder="00000-000" className={inputClass}
                value={campos.cep} onChange={(e) => setCampo('cep', e.target.value)} />
            </div>
            <div className="col-span-4">
              <label htmlFor="cidade" className={labelClass}>Cidade</label>
              <input id="cidade" required maxLength={100} className={inputClass}
                value={campos.cidade} onChange={(e) => setCampo('cidade', e.target.value)} />
            </div>
            <div className="col-span-2">
              <label htmlFor="estado" className={labelClass}>UF</label>
              <select id="estado" required className={inputClass}
                value={campos.estado} onChange={(e) => setCampo('estado', e.target.value)}>
                <option value="" disabled>--</option>
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
          </div>
        </section>

        <section className={cardClass}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold">Horário de funcionamento</h2>
            <button type="button" onClick={repetirSegunda}
              className="rounded-lg border border-slate-700 px-3 py-1 text-xs hover:border-slate-500">
              Repetir segunda até sexta
            </button>
          </div>

          <ul className="space-y-2">
            {dias.map((d) => {
              const label = DIAS.find((x) => x.value === d.dia)!.label
              return (
                <li key={d.dia} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 sm:grid-cols-[9rem_1fr]">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={d.aberto} className="accent-sky-400"
                      onChange={(e) => setDia(d.dia, { aberto: e.target.checked })} />
                    {label}
                  </label>

                  {d.aberto ? (
                    <div className="flex items-center gap-2">
                      <input type="time" required aria-label={`${label}: abertura`} className={inputClass}
                        value={d.abertura} onChange={(e) => setDia(d.dia, { abertura: e.target.value })} />
                      <span className="text-slate-500">às</span>
                      <input type="time" required aria-label={`${label}: fechamento`} className={inputClass}
                        value={d.fechamento} onChange={(e) => setDia(d.dia, { fechamento: e.target.value })} />
                    </div>
                  ) : (
                    <span className="text-sm text-slate-500">Fechado</span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        {success && <p role="status" className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{success}</p>}

        <button type="submit" disabled={saving} className={buttonClass}>
          {saving ? 'Salvando...' : jaCadastrado ? 'Salvar alterações' : 'Cadastrar lava-jato'}
        </button>
      </form>
    </main>
  )
}
