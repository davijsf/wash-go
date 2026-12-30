import { api } from './api'

export type CarCategory = 'Hatch' | 'Sedan' | 'Suv' | 'Pickup' | 'Motorcycle' | 'Van'

export interface MyCar {
  id: string
  marca: string
  modelo: string
  ano: number
  categoria: CarCategory
  cor: string | null
}

export type BookingState = 'Pending' | 'Accepted' | 'Paid'

export interface UpcomingBooking {
  id: string
  inicio: string // ISO
  servico: string
  lavaJato: string
  veiculo: string
  status: BookingState
}

export interface TopCarWash {
  id: string
  nome: string
  bairro: string
  cidade: string
  estado: string
  nota: number // 0..5
  avaliacoes: number
  precoMinimo: number | null
}

export interface MyCity {
  cidade: string
  estado: string
}

const CATEGORIES: CarCategory[] = ['Hatch', 'Sedan', 'Suv', 'Pickup', 'Motorcycle', 'Van']

interface ApiVehicle { id: string | number; brand: string; model: string; year: number; category: string; color?: string | null }

/** GET /api/vehicles */
export async function getMyCars(): Promise<MyCar[]> {
  const { data } = await api.get<ApiVehicle[]>('/api/vehicles/me')
  return data.map((v) => ({
    id: String(v.id),
    marca: v.brand,
    modelo: v.model,
    ano: v.year,
    categoria: (CATEGORIES.includes(v.category as CarCategory) ? v.category : 'Hatch') as CarCategory,
    cor: v.color ?? null,
  }))
}

interface ApiBooking { id: string; dataHora: string; servicoNome: string; carWashNome: string; veiculo: string; status: string }

/** GET /api/bookings/me (só futuros e não cancelados/recusados) */
export async function getUpcomingBookings(): Promise<UpcomingBooking[]> {
  const { data } = await api.get<ApiBooking[]>('/api/bookings/me')
  const ok: string[] = ['Pending', 'Accepted', 'Paid']
  return data
    .filter((b) => ok.includes(b.status) && new Date(b.dataHora).getTime() > Date.now())
    .sort((x, y) => new Date(x.dataHora).getTime() - new Date(y.dataHora).getTime())
    .slice(0, 3)
    .map((b) => ({ id: b.id, inicio: b.dataHora, servico: b.servicoNome, lavaJato: b.carWashNome, veiculo: b.veiculo, status: b.status as BookingState }))
}

/** GET /api/profile — cidade/estado do perfil (null se o cliente ainda não informou). */
export async function getMyCity(): Promise<MyCity | null> {
  const { data } = await api.get<{ cidade: string | null; estado: string | null }>('/api/profile')
  return data.cidade && data.estado ? { cidade: data.cidade, estado: data.estado } : null
}

interface ApiCarWash {
  id: string; nome: string; bairro: string; cidade: string; estado: string
  nota: number; totalAvaliacoes: number; precoMinimo: number | null
}

/** GET /api/carwashes?estado=&cidade=&ordenarPor=nota&limite=4 */
export async function getTopCarWashes(city: MyCity): Promise<TopCarWash[]> {
  const { data } = await api.get<ApiCarWash[]>('/api/carwashes', {
    params: { estado: city.estado, cidade: city.cidade, ordenarPor: 'nota', limite: 4 },
  })
  return data.map((c) => ({
    id: c.id, nome: c.nome, bairro: c.bairro, cidade: c.cidade, estado: c.estado,
    nota: c.nota, avaliacoes: c.totalAvaliacoes, precoMinimo: c.precoMinimo,
  }))
}
