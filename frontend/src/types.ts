export type TipoUsuario = 'CLIENTE' | 'DONO'

export interface AuthResponse {
  id: string
  nome: string
  email: string
  tipoUsuario: TipoUsuario
  token: string
}

export interface Me {
  id: string
  nome: string
  email: string
  telefone: string | null
  tipoUsuario: TipoUsuario
}

export interface RegisterPayload {
  nome: string
  email: string
  senha: string
  telefone?: string
  tipoUsuario: TipoUsuario
}

export interface LoginPayload {
  email: string
  senha: string
}
