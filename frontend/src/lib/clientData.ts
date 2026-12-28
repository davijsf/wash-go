/**
 * Camada de dados da home do cliente.
 *
 * Toda a tela consome SOMENTE estas funções. Hoje devolvem dados de exemplo (USE_MOCK = true).
 * Quando o backend estiver pronto, basta trocar o corpo de cada função pelo `api.get(...)` indicado
 * no comentário (e ajustar o mapeamento para os tipos abaixo, se o contrato for diferente).
 */
import { api } from './api'

/** Só os "mais bem avaliados" ainda são exemplo (o backend não tem avaliações). */
export const USE_MOCK = true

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

const wait = <T,>(v: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(v), ms))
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

/** GET /api/me (cidade do perfil). Enquanto não existir, o usuário escolhe na própria tela. */
export async function getMyCity(): Promise<MyCity | null> {
  if (USE_MOCK) return wait({ cidade: 'Campinas', estado: 'SP' }, 100)
  return null
}

/** GET /api/carwashes?estado=&cidade=&ordenarPor=nota&limite=4 */
export async function getTopCarWashes(city: MyCity): Promise<TopCarWash[]> {
  if (USE_MOCK) {
    return wait([
      { id: 'w1', nome: 'Lava Rápido Sol', bairro: 'Centro', ...city, nota: 4.9, avaliacoes: 212, precoMinimo: 45 },
      { id: 'w2', nome: 'Brilho Car', bairro: 'Cambuí', ...city, nota: 4.8, avaliacoes: 148, precoMinimo: 60 },
      { id: 'w3', nome: 'Espuma & Cia', bairro: 'Taquaral', ...city, nota: 4.7, avaliacoes: 96, precoMinimo: 50 },
      { id: 'w4', nome: 'Auto Spa Premium', bairro: 'Barão Geraldo', ...city, nota: 4.6, avaliacoes: 71, precoMinimo: 90 },
    ])
  }
  const { data } = await api.get<TopCarWash[]>('/api/carwashes', {
    params: { estado: city.estado, cidade: city.cidade, ordenarPor: 'nota', limite: 4 },
  })
  return data
}
