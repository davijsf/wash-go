import { Navigate, Outlet } from 'react-router-dom'
import type { TipoUsuario } from '../types'
import { useAuth } from './AuthContext'

/** Exige login. Com `role`, exige também esse tipo de conta (quem não tem volta para a home). */
export function ProtectedRoute({ role }: { role?: TipoUsuario }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-8 text-slate-400">Carregando...</p>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.tipoUsuario !== role) return <Navigate to="/" replace />

  return <Outlet />
}

