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
  cidade?: string | null
  estado?: string | null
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

export interface BusinessHours {
  diaSemana: number // 0 = domingo ... 6 = sábado
  abertura: string // "HH:mm"
  fechamento: string // "HH:mm"
}

export interface CarWash {
  id: string
  nome: string
  descricao: string | null
  telefone: string | null
  rua: string
  numero: string
  bairro: string
  cidade: string
  estado: string
  cep: string | null
  horarios: BusinessHours[]
  nota?: number,
  totalAvaliacoes?: number,
  precoMinimo?: number | null
}

export interface SaveCarWashPayload {
  nome: string
  descricao: string
  telefone: string
  rua: string
  numero: string
  bairro: string
  cidade: string
  estado: string
  cep: string
  horarios: BusinessHours[]
}


export type VehicleCategory = 'Hatch' | 'Sedan' | 'Suv' | 'Pickup' | 'Motorcycle' | 'Van'

export interface ServicePrice {
  vehicleCategory: VehicleCategory
  price: number
}

export interface WashService {
  id: string
  nome: string
  descricao: string
  duracaoMinutos: string
  ativo: boolean
  precos: ServicePrice[]
}

export interface SaveServicePayload {
  nome: string
  descricao: string
  duracaoMinutos: string
  status: 0 | 1
  precos: ServicePrice[]
}
