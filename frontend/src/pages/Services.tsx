import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api, getErrorMessage } from '../lib/api'
import type { SaveServicePayload, ServicePrice, VehicleCategory, WashService } from '../types'

const categories: { value: VehicleCategory; label: string; detail: string }[] = [
  { value: 'Hatch', label: 'Hatch', detail: 'Compactos' },
  { value: 'Sedan', label: 'Sedan', detail: 'Sedãs' },
  { value: 'Suv', label: 'SUV', detail: 'Utilitários' },
  { value: 'Pickup', label: 'Pickup', detail: 'Picapes' },
  { value: 'Motorcycle', label: 'Moto', detail: 'Motocicletas' },
  { value: 'Van', label: 'Van', detail: 'Vans' },
]

const emptyForm = { nome: '', descricao: '', duracaoMinutos: '30', ativo: true }
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
const field =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10'
const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryButton =
  'inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50'

function money(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function minutesToTimeSpan(minutes: number): string {
  const safeMinutes = Math.max(1, Math.round(minutes))
  const hours = Math.floor(safeMinutes / 60)
  const remainingMinutes = safeMinutes % 60

  return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}:00`
}

function timeSpanToMinutes(value: string | number): number {
  if (typeof value === 'number') return value

  const [hours, minutes, seconds = '0'] = value.split(':')
  return Number(hours) * 60 + Number(minutes) + Number(seconds) / 60
}

export default function Services() {
  const [services, setServices] = useState<WashService[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [prices, setPrices] = useState<Partial<Record<VehicleCategory, string>>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadServices = useCallback(async () => {
    const { data } = await api.get<WashService[]>('/api/carwashes/me/services')
    setServices(data)
  }, [])

  useEffect(() => {
    loadServices()
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [loadServices])

  const activeCount = useMemo(() => services.filter((s) => s.ativo).length, [services])

  function resetForm() {
    setForm(emptyForm)
    setPrices({})
    setEditingId(null)
    setFormOpen(false)
    setError('')
  }

  function startCreate() {
    setForm(emptyForm)
    setPrices({})
    setEditingId(null)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  function startEdit(service: WashService) {
    setForm({
      nome: service.nome,
      descricao: service.descricao ?? '',
      duracaoMinutos: String(timeSpanToMinutes(service.duracaoMinutos)),
      ativo: service.ativo,
    })
    setPrices(Object.fromEntries(service.precos.map((p) => [p.vehicleCategory, String(p.price)])))
    setEditingId(service.id)
    setError('')
    setSuccess('')
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function setPrice(category: VehicleCategory, value: string) {
    setPrices((current) => ({ ...current, [category]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const durationValue = Number(form.duracaoMinutos)
    if (!Number.isFinite(durationValue) || durationValue < 1 || durationValue > 1440) {
      setError('Informe uma duração válida entre 1 e 1440 minutos.')
      return
    }

    const precos: ServicePrice[] = categories
      .filter(({ value }) => prices[value]?.trim() !== undefined && prices[value]?.trim() !== '')
      .map(({ value }) => ({ vehicleCategory: value, price: Number(prices[value]) }))

    if (precos.length === 0) {
      setError('Informe o preço de pelo menos uma categoria de veículo.')
      return
    }
    if (precos.some((p) => !Number.isFinite(p.price) || p.price <= 0)) {
      setError('Todos os preços informados devem ser maiores que zero.')
      return
    }

    const payload = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim(),
      duracaoMinutos: minutesToTimeSpan(Number(form.duracaoMinutos)),
      status: form.ativo ? 0 : 1,
      precos,
    }

    setSaving(true)
    try {
      if (editingId) {
        await api.put(`/api/carwashes/me/services/${editingId}`, payload)
        setSuccess('Serviço atualizado com sucesso.')
      } else {
        await api.post('/api/carwashes/me/services', payload)
        setSuccess('Serviço cadastrado com sucesso.')
      }
      resetForm()
      await loadServices()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(service: WashService) {
    setError('')
    setSuccess('')
    try {
      await api.put(`/api/carwashes/me/services/${service.id}`, {
        nome: service.nome,
        descricao: service.descricao ?? '',
        duracaoMinutos: service.duracaoMinutos,
        ativo: !service.ativo,
        precos: service.precos,
      })
      await loadServices()
      setSuccess(service.ativo ? 'Serviço desativado.' : 'Serviço reativado.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function deleteService(service: WashService) {
    const confirmed = window.confirm(`Deseja excluir ou desativar o serviço “${service.nome}”?`)
    if (!confirmed) return
    setError('')
    setSuccess('')
    try {
      await api.delete(`/api/carwashes/me/services/${service.id}`)
      await loadServices()
      setSuccess('A operação foi concluída.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <main className="w-full text-slate-900">
      <div className="mx-auto max-w-6xl px-1 py-2 sm:px-2 sm:py-4">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-700">Gestão do negócio</p>
            <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Serviços e preços</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Cadastre os serviços oferecidos pelo seu lava-jato e defina um preço para cada tipo de veículo.
            </p>
          </div>
          {!formOpen && (
            <button onClick={startCreate} className={primaryButton}>
              ＋ Novo serviço
            </button>
          )}
        </div>

        <div className="mb-7 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total de serviços</p>
            <p className="mt-2 text-3xl font-black">{services.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Disponíveis</p>
            <p className="mt-2 text-3xl font-black text-emerald-600">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Inativos</p>
            <p className="mt-2 text-3xl font-black text-slate-400">{services.length - activeCount}</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {success}
          </div>
        )}

        {formOpen && (
          <form onSubmit={handleSubmit} className={`${panel} mb-8`}>
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                  {editingId ? 'Editar cadastro' : 'Novo cadastro'}
                </p>
                <h2 className="mt-1 text-xl font-bold">{editingId ? 'Atualize seu serviço' : 'Adicionar serviço'}</h2>
                <p className="mt-1 text-sm text-slate-500">Os preços podem variar conforme o veículo.</p>
              </div>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
              >
                Fechar ✕
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="service-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Nome do serviço
                </label>
                <input
                  id="service-name"
                  required
                  minLength={2}
                  maxLength={100}
                  className={field}
                  placeholder="Ex.: Lavagem completa"
                  value={form.nome ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="service-duration" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Duração estimada (minutos)
                </label>
                <input
                  id="service-duration"
                  required
                  type="number"
                  min={1}
                  max={1440}
                  className={field}
                  value={form.duracaoMinutos ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, duracaoMinutos: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="service-description" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Descrição <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <textarea
                  id="service-description"
                  rows={3}
                  maxLength={500}
                  className={field}
                  placeholder="Descreva o que está incluso neste serviço..."
                  value={form.descricao ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                />
              </div>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-6">
              <div className="mb-4">
                <h3 className="font-bold text-slate-900">Preços por categoria</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Preencha somente as categorias atendidas. Deixe em branco as demais.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <div key={category.value} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <label htmlFor={`price-${category.value}`} className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-800">{category.label}</span>
                      <span className="text-xs text-slate-400">{category.detail}</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">R$</span>
                      <input
                        id={`price-${category.value}`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        className={`${field} pl-10`}
                        placeholder="0,00"
                        value={prices[category.value] ?? ''}
                        onChange={(e) => setPrice(category.value, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.ativo)}
                  onChange={(e) => setForm((f) => ({ ...f, ativo: e.target.checked }))}
                  className="h-4 w-4 accent-cyan-600"
                />{' '}
                Serviço disponível para agendamento
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={resetForm} className={secondaryButton}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className={primaryButton}>
                  {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar serviço'}
                </button>
              </div>
            </div>
          </form>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Seus serviços</h2>
            <span className="text-xs text-slate-400">{services.length} cadastrado(s)</span>
          </div>
          {loading ? (
            <div className={`${panel} py-12 text-center text-sm text-slate-500`}>Carregando serviços...</div>
          ) : services.length === 0 ? (
            <div className={`${panel} flex flex-col items-center py-14 text-center`}>
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-2xl">✦</div>
              <h3 className="text-lg font-bold">Nenhum serviço cadastrado</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Adicione seu primeiro serviço e configure preços diferentes para cada categoria de veículo.
              </p>
              <button onClick={startCreate} className={`${primaryButton} mt-5`}>
                ＋ Cadastrar primeiro serviço
              </button>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {services.map((service) => (
                <article key={service.id} className={`${panel} transition hover:border-cyan-200`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{service.nome}</h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                            service.ativo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {service.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{service.descricao || 'Sem descrição'}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
                      ◷ {timeSpanToMinutes(service.duracaoMinutos)} min
                    </span>
                  </div>
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Tabela de preços
                    </p>
                    {service.precos?.length ? (
                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                        {service.precos.map((price) => (
                          <div key={price.vehicleCategory}>
                            <p className="text-xs text-slate-500">
                              {categories.find((c) => c.value === price.vehicleCategory)?.label ?? price.vehicleCategory}
                            </p>
                            <p className="mt-0.5 font-bold text-slate-900">{money(price.price)}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">Nenhum preço informado.</p>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button onClick={() => startEdit(service)} className={secondaryButton}>
                      Editar
                    </button>
                    <button onClick={() => toggleActive(service)} className={secondaryButton}>
                      {service.ativo ? 'Desativar' : 'Reativar'}
                    </button>
                    <button
                      onClick={() => deleteService(service)}
                      className="ml-auto rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}