import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import OwnerLayout from '../components/OwnerLayout'
import { api, getErrorMessage } from '../lib/api'
import type { WashService } from '../types'
import ClientHome from './ClientHome'

function StatCard({ label, value, helper, icon }: { label: string; value: string; helper: string; icon: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg text-cyan-700">{icon}</span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">{helper}</p></article>
}

function OwnerDashboard() {
  const [services, setServices] = useState<WashService[]>([])
  const [serviceError, setServiceError] = useState('')

  useEffect(() => {
    api.get<WashService[]>('/api/carwashes/me/services')
      .then(({ data }) => setServices(data))
      .catch((error) => {
        if (error.response?.status == 404) {
          setServices([])
          return
        }

        setServiceError(getErrorMessage(error))
      })
  }, [])

  const activeServices = services.filter((service) => service.ativo).length

  return <OwnerLayout>
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-cyan-700">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Visão geral</h1><p className="mt-1 text-sm text-slate-500">Acompanhe a operação do seu lava-jato em um só lugar.</p></div><Link to="/servicos" className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700">＋ Adicionar serviço</Link></div>

    <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Agendamentos futuros" value="—" helper="Gestão de agenda em breve" icon="▦" />
      <StatCard label="Faturamento" value="R$ —" helper="Integração de pagamentos em breve" icon="＄" />
      <StatCard label="Serviços ativos" value={serviceError ? '—' : String(activeServices)} helper={serviceError ? 'Não foi possível carregar' : `${services.length} serviço(s) cadastrado(s)`} icon="✦" />
      <StatCard label="Clientes" value="—" helper="Cadastro e histórico em breve" icon="♙" />
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-bold text-slate-900">Próximos agendamentos</h2><p className="mt-0.5 text-xs text-slate-400">Sua agenda de atendimentos</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">Em breve</span></div>
        <div className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-500">▦</span><h3 className="mt-4 font-semibold text-slate-800">Sua agenda aparecerá aqui</h3><p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">Quando a gestão de agendamentos estiver disponível no backend, você poderá acompanhar horários, veículos e serviços solicitados nesta área.</p></div>
      </article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Acesso rápido</h2><p className="mt-0.5 text-xs text-slate-400">Gerencie as informações do negócio</p></div><span className="text-xl text-cyan-600">↗</span></div>
        <div className="mt-5 space-y-3">
          <Link to="/servicos" className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-cyan-300 hover:bg-cyan-50/50"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg text-cyan-700">✦</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Serviços e preços</span><span className="block text-xs text-slate-500">Cadastre lavagens e valores por veículo</span></span><span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-700">→</span></Link>
          <Link to="/meu-lava-jato" className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-cyan-300 hover:bg-cyan-50/50"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg text-cyan-700">⌖</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Meu lava-jato</span><span className="block text-xs text-slate-500">Endereço e horários de funcionamento</span></span><span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-700">→</span></Link>
        </div>
        {serviceError && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{serviceError}</p>}
      </article>
    </section>

    <section className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 sm:p-6"><div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-800">Central de pagamentos</h2><p className="mt-1 text-sm text-slate-500">Resumo de recebimentos, repasses e histórico financeiro.</p></div><span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Disponível em uma próxima etapa</span></div></section>
    <p className="mt-8 text-center text-xs text-slate-400">WashGo · Painel do estabelecimento</p>
  </OwnerLayout>
}

// function ClientHome() {
//   const { user } = useAuth()
//   if (!user) return null
//   return (
//     <ClientLayout>
//       <section className="rounded-2xl border border-slate-200 bg-white p-6">
//         <h1 className="text-xl font-semibold">Olá, {user.nome}!</h1>
//         <p className="mt-2 text-sm text-slate-500">
//           Escolha um lava-jato, o serviço e o horário para agendar.
//         </p>
//         <div className="mt-5 flex flex-wrap gap-2">
//           <Link to="/agendar" className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700">
//             Agendar agora
//           </Link>
//           <Link to="/meus-agendamentos" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//             Meus agendamentos
//           </Link>
//         </div>
//       </section>
//     </ClientLayout>
//   )
// }

export default function Home() {
  const { user } = useAuth()
  if (user?.tipoUsuario === 'DONO') return <OwnerDashboard />
  if (user?.tipoUsuario === 'CLIENTE') return <ClientHome />
  return <Navigate to="/login" replace />
}
