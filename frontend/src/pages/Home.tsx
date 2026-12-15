import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Home() {
  const { user, logout } = useAuth()
  if (!user) return null

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <header className="mb-8 flex items-center justify-between">
        <p className="text-2xl font-bold">Wash<span className="text-sky-400">Go</span> 🚗</p>
        <button onClick={logout}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:border-slate-500">
          Sair
        </button>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h1 className="text-xl font-semibold">Olá, {user.nome}!</h1>
        <p className="mt-1 text-sm text-slate-400">
          {user.tipoUsuario === 'DONO'
            ? 'Em breve: cadastre seu lava-jato, horários e serviços.'
            : 'Em breve: encontre lava-jatos e agende sua lavagem.'}
        </p>

        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-slate-400">E-mail</dt><dd>{user.email}</dd>
          <dt className="text-slate-400">Telefone</dt><dd>{user.telefone || '—'}</dd>
          <dt className="text-slate-400">Tipo de conta</dt>
          <dd>{user.tipoUsuario === 'DONO' ? 'Dono de lava-jato' : 'Cliente'}</dd>
        </dl>
      </section>

      {user.tipoUsuario === 'DONO' && (
        <Link to="/meu-lava-jato"
          className="mt-4 block rounded-2xl border border-sky-400/40 bg-sky-400/10 p-5 transition hover:bg-sky-400/20">
          <span className="block font-semibold">Meu lava-jato →</span>
          <span className="block text-sm text-slate-400">Endereço, horários de funcionamento e dados do negócio.</span>
        </Link>
      )}
    </main>
  )
}
