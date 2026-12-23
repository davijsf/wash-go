import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  MapPin,
  Clock,
  Check,
  Plus,
  CalendarDays,
} from 'lucide-react'

import {
  getCarWashes,
  getCarWashServices,
  getMyVehicles,
  createVehicle,
  createBooking,
  type CarWash,
  type CarWashService,
  type Vehicle,
} from '../services/booking'

import { getAvailability, type Slot } from '../services/booking'
import { getErrorMessage } from '../lib/api'

import VehicleForm, { type VehiclePayload } from '../components/VehicleForm'
import ClientLayout from '../components/ClientLayout'

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function Book() {
  const [carWashes, setCarWashes] = useState<CarWash[]>([])
  const [services, setServices] = useState<CarWashService[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])

  const [selectedCarWash, setSelectedCarWash] =
    useState<CarWash | null>(null)

  const [selectedService, setSelectedService] =
    useState<CarWashService | null>(null)

  const [selectedVehicle, setSelectedVehicle] =
    useState<Vehicle | null>(null)

  const [step, setStep] = useState(1)
  const [date, setDate] = useState('')

  const [slots, setSlots] = useState<Slot[]>([])
  const [slot, setSlot] = useState<Slot | null>(null)

  const [showVehicleForm, setShowVehicleForm] = useState(false)

  const [loading, setLoading] = useState(true)
  const [loadingServices, setLoadingServices] = useState(false)
  const [loadingVehicles, setLoadingVehicles] = useState(false)
  const [savingVehicle, setSavingVehicle] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)

  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCarWashes() {
      try {
        setError('')
        const data = await getCarWashes()
        setCarWashes(data)
      } catch {
        setError('Não foi possível carregar os lava-jatos.')
      } finally {
        setLoading(false)
      }
    }

    loadCarWashes()
  }, [])

  useEffect(() => {
    setSlot(null)
    setSlots([])

    if (!selectedCarWash || !selectedService || !date) return

    let cancelled = false
    setLoadingSlots(true)

    getAvailability(selectedCarWash.id, selectedService.id, date)
      .then((d) => {
        if (!cancelled) setSlots(d.horarios)
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorMessage(e))
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedCarWash, selectedService, date])

  async function handleSelectCarWash(carWash: CarWash) {
    setSelectedCarWash(carWash)
    setSelectedService(null)
    setSelectedVehicle(null)
    setServices([])
    setLoadingServices(true)
    setError('')

    try {
      const data = await getCarWashServices(carWash.id)
      setServices(data)
      setStep(2)
    } catch {
      setError('Não foi possível carregar os serviços desse lava-jato.')
    } finally {
      setLoadingServices(false)
    }
  }

  function handleSelectService(service: CarWashService) {
    setSelectedService(service)
  }

  async function loadVehicles() {
    setLoadingVehicles(true)
    setError('')

    try {
      const data = await getMyVehicles()
      setVehicles(data)
    } catch {
      setError('Não foi possível carregar seus veículos.')
    } finally {
      setLoadingVehicles(false)
    }
  }

  async function handleContinueToVehicle() {
    await loadVehicles()
    setStep(3)
  }

  async function handleCreateVehicle(payload: VehiclePayload) {
    setSavingVehicle(true)
    setError('')
    try {
      const vehicle = await createVehicle(payload)
      setVehicles((current) => [...current, vehicle])
      setSelectedVehicle(vehicle)
      setShowVehicleForm(false)
    } catch (e) {
      setError(getErrorMessage(e))   // import { getErrorMessage } from '../lib/api'
    } finally {
      setSavingVehicle(false)
    }
  }


  async function handleBooking() {
    if (!selectedCarWash || !selectedService || !selectedVehicle) {
      setError('Selecione o lava-jato, serviço e veículo.')
      return
    }

    if (!slot) {
      setError('Selecione o horário.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await createBooking({
        carWashId: selectedCarWash.id,
        serviceId: selectedService.id,
        vehicleId: selectedVehicle.id,
        dataHora: slot.inicio,
      })

      setStep(5)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  const selectedPrice = selectedService?.precos.find(
    (price) => price.vehicleCategory === selectedVehicle?.category,
  )?.price

  if (loading) {
    return (
      <ClientLayout>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500 shadow-sm">
          Carregando lava-jatos...
        </div>
      </ClientLayout>
    )
  }

  return (
    <ClientLayout>
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">
            Agendar lavagem
          </h1>

          <p className="mt-2 text-slate-500">
            Escolha o lava-jato e o serviço desejado.
          </p>
        </header>

        <div className="mb-8 flex items-center gap-3">
          {[1, 2, 3, 4].map((number) => (
            <div key={number} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  step > number
                    ? 'bg-emerald-500 text-white'
                    : step === number
                      ? 'bg-cyan-500 text-white'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step > number ? <Check size={18} /> : number}
              </div>

              {number < 4 && (
                <div className="h-1 flex-1 rounded bg-slate-100">
                  <div
                    className={`h-full rounded bg-cyan-500 transition-all ${
                      step > number ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {step === 1 && (
          <>
            <h2 className="mb-5 text-xl font-semibold">
              1. Escolha o lava-jato
            </h2>

            {carWashes.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">
                Nenhum lava-jato disponível.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {carWashes.map((carWash) => (
                  <article
                    key={carWash.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-cyan-500"
                  >
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                      <CarFront size={26} />
                    </div>

                    <h3 className="text-xl font-semibold">
                      {carWash.nome}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      {carWash.descricao ||
                        'Conheça os serviços disponíveis.'}
                    </p>

                    <div className="mt-4 flex items-start gap-2 text-sm text-slate-500">
                      <MapPin size={18} className="mt-0.5 shrink-0" />

                      <span>
                        {carWash.rua}, {carWash.numero} - {carWash.bairro}
                        <br />
                        {carWash.cidade} - {carWash.estado}
                      </span>
                    </div>

                    <button
                      disabled={loadingServices}
                      onClick={() => handleSelectCarWash(carWash)}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-50"
                    >
                      {loadingServices ? 'Carregando...' : 'Selecionar'}
                      <ArrowRight size={18} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {step === 2 && selectedCarWash && (
          <>
            <button
              onClick={() => setStep(1)}
              className="mb-5 flex items-center gap-2 text-sm text-slate-500 transition hover:text-cyan-400"
            >
              <ArrowLeft size={18} />
              Voltar aos lava-jatos
            </button>

            <h2 className="text-xl font-semibold">
              2. Escolha o serviço
            </h2>

            <p className="mb-5 mt-2 text-slate-500">
              Estabelecimento: {selectedCarWash.nome}
            </p>

            {services.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">
                Esse lava-jato ainda não possui serviços disponíveis.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((service) => {
                  const selected = selectedService?.id === service.id

                  return (
                    <article
                      key={service.id}
                      onClick={() => handleSelectService(service)}
                      className={`cursor-pointer rounded-2xl border bg-white p-5 transition ${
                        selected
                          ? 'border-cyan-500 ring-1 ring-cyan-500'
                          : 'border-slate-200 hover:border-cyan-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <h3 className="text-xl font-semibold">
                          {service.nome}
                        </h3>

                        {selected && (
                          <Check className="text-cyan-400" size={20} />
                        )}
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        {service.descricao ||
                          'Serviço de lavagem automotiva.'}
                      </p>

                      <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                        <Clock size={18} />
                        {service.duracaoMinutos} minutos
                      </div>

                      <div className="mt-5 border-t border-slate-200 pt-4">
                        <p className="mb-3 text-sm font-medium text-slate-600">
                          Preços por veículo
                        </p>

                        <div className="space-y-2">
                          {service.precos.map((price, index) => (
                            <div
                              key={`${service.id}-${price.vehicleCategory}-${index}`}
                              className="flex items-center justify-between text-sm"
                            >
                              <span className="text-slate-500">
                                {price.vehicleCategory}
                              </span>

                              <span className="font-semibold text-emerald-700">
                                {currency.format(price.price)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {selectedService && (
              <div className="mt-8 flex justify-end">
                <button
                  onClick={handleContinueToVehicle}
                  className="flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700"
                >
                  Continuar
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <button
              onClick={() => setStep(2)}
              className="mb-5 flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-400"
            >
              <ArrowLeft size={18} />
              Voltar aos serviços
            </button>

            <h2 className="text-xl font-semibold">
              3. Escolha seu veículo
            </h2>

            <p className="mt-2 text-slate-500">
              Selecione o veículo que será utilizado no agendamento.
            </p>

            {loadingVehicles ? (
              <p className="mt-6 text-slate-500">
                Carregando veículos...
              </p>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {vehicles.map((vehicle) => {
                  const selected = selectedVehicle?.id === vehicle.id

                  return (
                    <button
                      key={vehicle.id}
                      onClick={() => setSelectedVehicle(vehicle)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/10'
                          : 'border-slate-200 bg-slate-50 hover:border-cyan-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <CarFront className="text-cyan-400" />

                        {selected && (
                          <Check size={18} className="text-cyan-400" />
                        )}
                      </div>

                      <h3 className="mt-3 font-semibold">
                        {vehicle.brand} {vehicle.model}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {vehicle.year} · {vehicle.category}
                      </p>

                      {vehicle.color && (
                        <p className="text-sm text-slate-500">
                          Cor: {vehicle.color}
                        </p>
                      )}
                    </button>
                  )
                })}
              </div>
            )}

            <button
              onClick={() => setShowVehicleForm(!showVehicleForm)}
              className="mt-5 flex items-center gap-2 text-cyan-400 hover:text-cyan-300"
            >
              <Plus size={18} />
              Cadastrar outro veículo
            </button>

            {showVehicleForm && <VehicleForm saving={savingVehicle} onSubmit={handleCreateVehicle} />}

            {selectedVehicle && (
              <button
                onClick={() => setStep(4)}
                className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white hover:bg-cyan-700"
              >
                Escolher data e horário
                <ArrowRight size={18} />
              </button>
            )}
          </section>
        )}

        {step === 4 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <button
              onClick={() => setStep(3)}
              className="mb-5 flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-400"
            >
              <ArrowLeft size={18} />
              Voltar aos veículos
            </button>

            <h2 className="text-xl font-semibold">
              4. Data e horário
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm text-slate-500">
                  Data
                </span>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <CalendarDays className="text-cyan-400" />

                  <input
                    type="date"
                    required
                    min={getToday()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-transparent text-slate-900 outline-none"
                  />
                </div>
              </label>

              <div className="sm:col-span-2">
                <span className="text-sm text-slate-500">Horário</span>
                {loadingSlots ? (
                  <p className="mt-2 text-slate-500">Buscando horários...</p>
                ) : !date ? (
                  <p className="mt-2 text-slate-500">Escolha uma data.</p>
                ) : slots.length === 0 ? (
                  <p className="mt-2 text-slate-500">Nenhum horário livre neste dia.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.inicio}
                        type="button"
                        onClick={() => setSlot(s)}
                        className={`rounded-lg border px-3.5 py-2 text-sm font-semibold ${
                          slot?.inicio === s.inicio
                            ? 'border-cyan-500 bg-cyan-500 text-white'
                            : 'border-slate-200 text-slate-700 hover:border-cyan-500'
                        }`}
                      >
                        {s.hora}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="mb-3 font-semibold">Resumo</h3>

              <p className="text-sm text-slate-500">
                Lava-jato: {selectedCarWash?.nome}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Serviço: {selectedService?.nome}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Veículo: {selectedVehicle?.brand} {selectedVehicle?.model}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Data: {date} às {slot?.hora}
              </p>

              <p className="mt-4 text-lg font-bold text-emerald-700">
                {selectedPrice !== undefined
                  ? currency.format(selectedPrice)
                  : 'Preço indisponível para esta categoria'}
              </p>
            </div>

            <button
              disabled={
                submitting ||
                !slot ||
                selectedPrice === undefined
              }
              onClick={handleBooking}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              {submitting ? 'Agendando...' : 'Confirmar agendamento'}
              <Check size={18} />
            </button>
          </section>
        )}

        {step === 5 && (
          <section className="rounded-2xl border border-emerald-500/30 bg-white p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700">
              <Check size={32} />
            </div>

            <h2 className="mt-5 text-2xl font-bold">
              Agendamento realizado!
            </h2>

            <p className="mt-3 text-slate-500">
              Sua solicitação foi enviada com sucesso.
            </p>

            <p className="mt-4 font-semibold">
              {selectedCarWash?.nome}
            </p>

            <p className="text-slate-500">
              {selectedService?.nome}
            </p>

            <p className="mt-2 text-slate-500">
              {selectedVehicle?.brand} {selectedVehicle?.model}
            </p>

            <p className="mt-2 text-slate-500">
              {date} às {slot?.hora}
            </p>

            <p className="mt-4 text-lg font-bold text-emerald-700">
              {selectedPrice !== undefined
                ? currency.format(selectedPrice)
                : ''}
            </p>

            <button
              onClick={() => window.location.href = '/'}
              className="mt-8 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white hover:bg-cyan-700"
            >
              Voltar ao início
            </button>
          </section>
        )}
      </div>
    </ClientLayout>
  )
}
