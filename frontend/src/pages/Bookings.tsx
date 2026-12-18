import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, getErrorMessage } from '../lib/api';

type BookingStatus = 1 | 2 | 3 | 4 | 5 | 6

type Booking = {
    id: string,
    carWashId: string
    carWashNome: string
    serviceId: string
    servicoNome: string
    vehicleId: number
    veiculo: string
    categoriaVeiculo: string
    dataHora: string
    duracaoMinutos: string
    valor: number
    status: BookingStatus
    clientId: string
    clienteNome: string
}

const statusInfo: Record<
    BookingStatus,
    { label: string; className: string }
> = {
    1: {
        label: 'Pendente',
        className: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    },
    2: {
        label: 'Aceito',
        className: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    },
    3: {
        label: 'Recusado',
        className: 'bg-red-50 text-red-700 ring-red-600/20',
    },
    4: {
        label: 'Pago',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    },
    5: {
        label: 'Concluído',
        className: 'bg-slate-100 text-slate-700 ring-slate-600/20',
    },
    6: {
        label: 'Cancelado',
        className: 'bd-slate-100 text-slate-500 ring-slate-500/20',
    }
}

const statusOptions = [
    { value: 'all', label: 'Todos os status' },
    { value: '1', label: 'Pendentes' },
    { value: '2', label: 'Aceitos' },
    { value: '3', label: 'Recusados' },
    { value: '4', label: 'Pagos' },
    { value: '5', label: 'Concluídos' },
    { value: '6', label: 'Cancelados' },
]

function formatCurrency(value: number) {
    return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    })
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString('pt-BR')
}

function formatTime(value: string) {
    return new Date(value).toLocaleDateString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
    })
}

function formatDuration(value: string) {
    const [hours=0, minutes=0] = value.split(':').map(Number)

    if (hours && minutes) return `${hours}h ${minutes}min`
    if (hours) return `${hours}h`
    return `${minutes}min`
}

function getAvailableActions(status: BookingStatus) {
  switch (status) {
    case 1:
      return [
        { label: 'Aceitar', value: 2, className: 'bg-cyan-600 text-white hover:bg-cyan-700' },
        { label: 'Recusar', value: 3, className: 'border border-red-200 text-red-600 hover:bg-red-50' },
      ]
    case 2:
      return [
        { label: 'Concluir', value: 5, className: 'bg-emerald-600 text-white hover:bg-emerald-700' },
        { label: 'Cancelar', value: 6, className: 'border border-red-200 text-red-600 hover:bg-red-50' },
      ]
    case 4:
      return [
        { label: 'Concluir', value: 5, className: 'bg-emerald-600 text-white hover:bg-emerald-700' },
      ]
    default:
      return []
  }
}

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [date, setDate] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get<Booking[]>(
        '/api/carwashes/me/bookings',
        {
          params: date ? { data: date } : {},
        },
      )

      setBookings(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    void loadBookings()
  }, [loadBookings])

  async function updateStatus(id: string, status: number) {
    try {
      setUpdatingId(id)
      setError('')

      await api.patch(`/api/carwashes/me/bookings/${id}/status`, {
        status,
      })

      await loadBookings()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === 'all' ||
        booking.status === Number(statusFilter)

      const term = search.trim().toLowerCase()

      const matchesSearch =
        !term ||
        booking.clienteNome.toLowerCase().includes(term) ||
        booking.veiculo.toLowerCase().includes(term) ||
        booking.servicoNome.toLowerCase().includes(term)

      return matchesStatus && matchesSearch
    })
  }, [bookings, statusFilter, search])

  const pendingCount = bookings.filter((b) => b.status === 1).length
  const acceptedCount = bookings.filter((b) => b.status === 2).length
  const completedCount = bookings.filter((b) => b.status === 5).length

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-cyan-600">Gestão do negócio</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Agendamentos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Acompanhe e gerencie os serviços agendados no seu lava-jato.
          </p>
        </div>

        <button
          onClick={() => void loadBookings()}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          ↻ Atualizar
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total de agendamentos"
          value={bookings.length}
          icon="▦"
          color="cyan"
        />
        <SummaryCard
          title="Pendentes"
          value={pendingCount}
          icon="◷"
          color="amber"
        />
        <SummaryCard
          title="Aceitos"
          value={acceptedCount}
          icon="✓"
          color="blue"
        />
        <SummaryCard
          title="Concluídos"
          value={completedCount}
          icon="★"
          color="emerald"
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="font-bold text-slate-900">Lista de agendamentos</h2>
          <p className="mt-1 text-sm text-slate-500">
            Consulte os detalhes e atualize as solicitações recebidas.
          </p>
        </div>

        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_190px_190px]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, veículo ou serviço..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
          />
        </div>

        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              className="font-bold"
              aria-label="Fechar mensagem"
            >
              ×
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Carregando agendamentos...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-14 text-center">
            <div className="text-3xl text-slate-300">▦</div>
            <p className="mt-3 font-semibold text-slate-700">
              Nenhum agendamento encontrado
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Tente alterar os filtros ou aguarde novas solicitações.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => {
              const actions = getAvailableActions(booking.status)
              const status = statusInfo[booking.status]

              return (
                <article
                  key={booking.id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {booking.clienteNome}
                        </h3>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.className}`}>
                          {status.label}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
                        <Detail label="Serviço" value={booking.servicoNome} />
                        <Detail label="Veículo" value={booking.veiculo} />
                        <Detail
                          label="Data"
                          value={formatDate(booking.dataHora)}
                        />
                        <Detail
                          label="Horário"
                          value={formatTime(booking.dataHora)}
                        />
                        <Detail
                          label="Duração"
                          value={formatDuration(booking.duracaoMinutos)}
                        />
                        <Detail
                          label="Valor"
                          value={formatCurrency(booking.valor)}
                          highlight
                        />
                      </div>
                    </div>

                    {actions.length > 0 && (
                      <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                        {actions.map((action) => (
                          <button
                            key={action.value}
                            disabled={updatingId === booking.id}
                            onClick={() => {
                              const confirmed = window.confirm(
                                `Deseja realmente ${action.label.toLowerCase()} este agendamento?`,
                              )

                              if (confirmed) {
                                void updateStatus(booking.id, action.value)
                              }
                            }}
                            className={`rounded-lg px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${action.className}`}
                          >
                            {updatingId === booking.id
                              ? 'Salvando...'
                              : action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {!loading && filteredBookings.length > 0 && (
          <p className="mt-4 text-xs text-slate-400">
            Exibindo {filteredBookings.length} de {bookings.length} agendamento(s).
          </p>
        )}
      </section>
    </div>
  )
}

type SummaryCardProps = {
  title: string
  value: number
  icon: string
  color: 'cyan' | 'amber' | 'blue' | 'emerald'
}

function SummaryCard({ title, value, icon, color }: SummaryCardProps) {
  const colors = {
    cyan: 'bg-cyan-50 text-cyan-700',
    amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold ${colors[color]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  )
}

function Detail({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-0.5 font-medium ${highlight ? 'text-cyan-700' : 'text-slate-700'}`}>
        {value}
      </p>
    </div>
  )
}
