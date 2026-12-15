import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getErrorMessage } from '../lib/api'
import type { TipoUsuario } from '../types'
import { inputClass } from './AuthLayout'
import registerBg from '../assets/register-bg.png'

interface UserTypeOption {
  value: TipoUsuario
  label: string
  hint: string
}

const USER_TYPE_OPTIONS: UserTypeOption[] = [
  { value: 'CLIENTE', label: 'Sou cliente', hint: 'Quero agendar lavagens' },
  { value: 'DONO', label: 'Tenho um lava-jato', hint: 'Quero receber agendamentos' },
]

const BACKGROUND_STYLE = {
  backgroundImage: `
    linear-gradient(
      rgba(17, 24, 39, 0.65),
      rgba(17, 24, 39, 0.80)
    ),
    url(${registerBg})
  `,
}

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [tipoUsuario, setTipoUsuario] = useState<TipoUsuario>('CLIENTE')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await register({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        telefone: telefone.trim() || undefined,
        tipoUsuario,
      })
      navigate('/', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 bg-cover bg-center px-4 py-10"
      style={BACKGROUND_STYLE}
    >
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-cyan-400/30 bg-slate-950/75 p-8 shadow-2xl backdrop-blur-md">
        {/* Logo WashGo */}

        <h1 className="mb-2 text-center text-2xl font-bold text-white">
          Crie sua conta
        </h1>

        <p className="mb-6 text-center text-slate-400">
          Comece a usar o WashGo hoje mesmo.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Tipo de conta</legend>
            {USER_TYPE_OPTIONS.map((option) => {
              const isSelected = tipoUsuario === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTipoUsuario(option.value)}
                  aria-pressed={isSelected}
                  className={[
                    'rounded-lg border px-3 py-2 text-left text-sm transition',
                    isSelected
                      ? 'border-cyan-400 bg-cyan-400/10 text-white'
                      : 'border-slate-700 text-slate-200 hover:border-slate-500',
                  ].join(' ')}
                >
                  <span className="block font-medium">{option.label}</span>
                  <span className="block text-xs text-slate-400">{option.hint}</span>
                </button>
              )
            })}
          </fieldset>

          <div>
            <label htmlFor="nome" className="mb-1 block text-sm text-slate-300">
              Nome
            </label>
            <input
              id="nome"
              type="text"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              className={inputClass}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-slate-300">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="telefone" className="mb-1 block text-sm text-slate-300">
              Telefone (opcional)
            </label>
            <input
              id="telefone"
              type="tel"
              maxLength={20}
              autoComplete="tel"
              className={inputClass}
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="senha" className="mb-1 block text-sm text-slate-300">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              required
              minLength={8}
              maxLength={100}
              autoComplete="new-password"
              className={inputClass}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <p className="mt-1 text-xs text-slate-500">Mínimo de 8 caracteres.</p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Criando conta...' : 'Cadastrar'}
            </button>

            <Link
              to="/login"
              className="w-full rounded-lg border border-slate-600 px-4 py-3 text-center text-white transition hover:border-cyan-400 hover:text-cyan-400"
            >
              Voltar ao login
            </Link>
          </div>
        </form>
      </div>
    </main>
  )
}