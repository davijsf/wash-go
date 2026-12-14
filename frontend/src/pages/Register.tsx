import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getErrorMessage } from '../lib/api'
import type { TipoUsuario } from '../types'
import { AuthLayout, buttonClass, inputClass } from './AuthLayout'

const tipos: { value: TipoUsuario; label: string; hint: string }[] = [
  { value: 'CLIENTE', label: 'Sou cliente', hint: 'Quero agendar lavagens' },
  { value: 'DONO', label: 'Tenho um lava-jato', hint: 'Quero receber agendamentos' },
]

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

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register({ nome, email, senha, telefone: telefone || undefined, tipoUsuario })
      navigate('/', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Leva menos de um minuto.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {tipos.map((t) => (
            <button key={t.value} type="button" onClick={() => setTipoUsuario(t.value)}
              aria-pressed={tipoUsuario === t.value}
              className={
                'rounded-lg border px-3 py-2 text-left text-sm transition ' +
                (tipoUsuario === t.value
                  ? 'border-sky-400 bg-sky-400/10'
                  : 'border-slate-700 hover:border-slate-500')
              }>
              <span className="block font-medium">{t.label}</span>
              <span className="block text-xs text-slate-400">{t.hint}</span>
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="nome" className="mb-1 block text-sm text-slate-300">Nome</label>
          <input id="nome" required minLength={2} maxLength={120} autoComplete="name" className={inputClass}
            value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm text-slate-300">E-mail</label>
          <input id="email" type="email" required autoComplete="email" className={inputClass}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="telefone" className="mb-1 block text-sm text-slate-300">Telefone (opcional)</label>
          <input id="telefone" type="tel" maxLength={20} autoComplete="tel" className={inputClass}
            value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </div>
        <div>
          <label htmlFor="senha" className="mb-1 block text-sm text-slate-300">Senha</label>
          <input id="senha" type="password" required minLength={8} maxLength={100} autoComplete="new-password"
            className={inputClass} value={senha} onChange={(e) => setSenha(e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">Mínimo de 8 caracteres.</p>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

        <button type="submit" disabled={submitting} className={buttonClass}>
          {submitting ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Já tem conta?{' '}
        <Link to="/login" className="text-sky-400 hover:underline">Entrar</Link>
      </p>
    </AuthLayout>
  )
}
