/**
 * Camada de dados da home do cliente.
 *
 * Toda a tela consome SOMENTE estas funções. Hoje devolvem dados de exemplo (USE_MOCK = true).
 * Quando o backend estiver pronto, basta trocar o corpo de cada função pelo `api.get(...)` indicado
 * no comentário (e ajustar o mapeamento para os tipos abaixo, se o contrato for diferente).
 */
import { api } from './api'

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
const inDays = (d: number, h: number) => {
  const x = new Date()
  x.setDate(x.getDate() + d)
  x.setHours(h, 0, 0, 0)
  return x.toISOString()
}

/** GET /api/vehicles */
export async function getMyCars(): Promise<MyCar[]> {
  if (USE_MOCK) {
    return wait([
      { id: 'c1', marca: 'Volkswagen', modelo: 'Gol', ano: 2020, categoria: 'Hatch', cor: 'Vermelho' },
      { id: 'c2', marca: 'Toyota', modelo: 'Corolla', ano: 2022, categoria: 'Sedan', cor: 'Prata' },
      { id: 'c3', marca: 'Jeep', modelo: 'Compass', ano: 2023, categoria: 'Suv', cor: 'Preto' },
    ])
  }
  const { data } = await api.get<MyCar[]>('/api/vehicles')
  return data
}

/** GET /api/bookings/mine (filtrar futuros e não cancelados) */
export async function getUpcomingBookings(): Promise<UpcomingBooking[]> {
  if (USE_MOCK) {
    return wait([
      { id: 'b1', inicio: inDays(1, 9), servico: 'Lavagem completa', lavaJato: 'Lava Rápido Sol', veiculo: 'Toyota Corolla', status: 'Accepted' },
      { id: 'b2', inicio: inDays(4, 14), servico: 'Higienização interna', lavaJato: 'Brilho Car', veiculo: 'Volkswagen Gol', status: 'Pending' },
    ])
  }
  const { data } = await api.get<UpcomingBooking[]>('/api/bookings/mine')
  return data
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
