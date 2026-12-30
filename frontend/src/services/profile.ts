import { api } from '../lib/api'

export interface Profile {
  id: string
  nome: string
  email: string
  telefone: string | null
  cidade: string | null
  estado: string | null
}

export const getProfile = () => api.get<Profile>('/api/profile').then((r) => r.data)
export const updateProfile = (p: { nome: string; telefone: string; cidade: string; estado: string }) =>
  api.put<Profile>('/api/profile', p).then((r) => r.data)
