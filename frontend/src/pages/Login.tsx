import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getErrorMessage } from '../lib/api'
import heroImage from '../assets/car-wash-hero.png'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [emailStep, setEmailStep] = useState(false)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email, senha })
      navigate('/', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main
      className="login-page"
      style={{ backgroundImage: `linear-gradient(90deg, rgba(9, 16, 29, .97) 0%, rgba(9, 16, 29, .91) 35%, rgba(9, 16, 29, .48) 68%, rgba(9, 16, 29, .18) 100%), url(${heroImage})` }}
    >
      <div className="login-content">
        <Link to="/" className="login-brand" aria-label="WashGo - início">
          Wash<span>Go</span><i />
        </Link>

        <div className="login-copy">
          <span className="login-eyebrow"><span /> CUIDADO AUTOMOTIVO, SEM COMPLICAÇÃO</span>
          <h1>Seu carro merece<br />esse <span>cuidado.</span></h1>

        </div>

        <section className="login-actions" aria-label="Acessar sua conta">
          {!emailStep ? (
            <>
              <button type="button" className="social-login-button" disabled>
                <span className="apple-mark" aria-hidden="true">
                  <svg viewBox="0 0 384 512" width="16" height="16" fill="currentColor">
                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                  </svg>
                </span>
                Continuar com Apple
                <span className="coming-soon">Em breve</span>
              </button>
              <button type="button" className="social-login-button" disabled>
                <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.42 37.95 46.98 31.8 46.98 24.55Z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.56 2.56 10.78l7.97-6.19Z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                </svg>
                Continuar com Google
                <span className="coming-soon">Em breve</span>
              </button>
              <div className="login-divider"><span />ou<span /></div>
              <button type="button" className="email-login-button" onClick={() => { setEmailStep(true); setError('') }}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
                  <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Entrar com e-mail
                <span aria-hidden="true">→</span>
              </button>
              <p className="login-register-prompt">Ainda não tem uma conta? <Link to="/cadastro">Criar conta</Link></p>
            </>
          ) : (
            <>
              <button type="button" className="login-back" onClick={() => { setEmailStep(false); setError('') }}>
                <span aria-hidden="true">←</span> Voltar às opções de acesso
              </button>
              <form onSubmit={handleSubmit} className="login-form">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <label htmlFor="senha">Senha</label>
                <input
                  id="senha"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                {error && <p role="alert" className="login-error">{error}</p>}
                <button type="submit" disabled={submitting} className="email-login-button submit-login">
                  {submitting ? 'Entrando...' : 'Entrar'}
                  <span aria-hidden="true">→</span>
                </button>
              </form>
              <p className="login-register-prompt">Ainda não tem uma conta? <Link to="/cadastro">Criar conta</Link></p>
            </>
          )}
        </section>

        <p className="login-footer">© {new Date().getFullYear()} WashGo. Seu cuidado começa aqui.</p>
      </div>
      <div className="login-image-caption"><span /> PERFORMANCE • BRILHO • CUIDADO</div>
    </main>
  )
}
