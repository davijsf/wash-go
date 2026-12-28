import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Search, CalendarDays, Car, User, Star, LogOut } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

type Props = { children: ReactNode }

const navItems = [
  { label: 'Início', to: '/', icon: Home, active: true },
  { label: 'Buscar lava-jato', to: '/agendar', icon: Search, active: true },
  { label: 'Agendamentos', to: '/meus-agendamentos', icon: CalendarDays, active: true },
  { label: 'Meus carros', to: '/meus-carros', icon: Car, active: true },
  { label: 'Meu perfil', to: '/perfil', icon: User, active: false },
  { label: 'Avaliações', to: '/avaliacoes', icon: Star, active: false },
]

export default function ClientLayout({ children }: Props) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [hidden, setHidden] = useState(false)

  // A barra do topo some suavemente ao rolar para baixo e volta ao rolar para cima / chegar no topo.
  useEffect(() => {
    let last = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (y <= 8 || y < last - 6) setHidden(false)
        else if (y > last + 6) setHidden(true)
        last = y
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const sair = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      <aside className="border-b border-slate-200 bg-[#111827] text-slate-100 lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r lg:border-slate-800">
        <div className="flex items-center justify-between px-5 py-5 lg:px-6">
          <NavLink to="/" className="text-2xl font-extrabold tracking-tight">
            Wash<span className="text-cyan-400">Go</span>
            <span className="ml-2 text-lg">🚘</span>
          </NavLink>
          <button
            onClick={sair}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 lg:hidden"
          >
            Sair
          </button>
        </div>

        <div className="hidden px-6 pb-4 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-500">Área do cliente</p>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-3">
          {navItems.map((item) => {
            const Icon = item.icon

            return item.active && item.to ? (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition lg:w-full ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-400/20'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ) : (
              <div
                key={item.label}
                title="Funcionalidade ainda não disponível"
                className="flex shrink-0 cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 lg:w-full"
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" />
                <span>{item.label}</span>
                <span className="ml-auto hidden rounded-md bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500 lg:inline">
                  Em breve
                </span>
              </div>
            )
          })}
        </nav>

        <div className="hidden border-t border-slate-800 p-4 lg:block">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-800/70 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/15 font-bold text-cyan-300">
              {user?.nome?.charAt(0)?.toUpperCase() || 'C'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.nome}</p>
              <p className="text-xs text-slate-400">Cliente</p>
            </div>
          </div>
          <button
            onClick={sair}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={18} strokeWidth={2} className="shrink-0" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-64">
        <header
          className={`sticky top-0 z-20 hidden h-[72px] items-center justify-between border-b border-slate-200 bg-white/90 px-8 backdrop-blur transition-all duration-300 ease-out lg:flex ${
            hidden ? 'pointer-events-none -translate-y-full opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <div>
            <p className="text-xs text-slate-400">Área do cliente</p>
            <p className="text-sm font-semibold text-slate-700">Olá, {user?.nome?.split(' ')[0]}</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Conta ativa
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}