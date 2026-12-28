import { api } from '../lib/api'

export interface CarWash {
  id: string
  nome: string
  descricao?: string | null
  rua: string
  numero: string
  bairro: string
  cidade: string
  estado: string
}

export interface ServicePrice {
  vehicleCategory: string
  price: number
}

export interface CarWashService {
  id: string
  nome: string
  descricao?: string | null
  duracaoMinutos: number
  status: string
  precos: ServicePrice[]
}

export interface Vehicle {
  id: number
  brand: string
  model: string
  year: number
  category: string
  color?: string | null
}

export interface CreateBookingRequest {
  carWashId: string
  serviceId: string
  vehicleId: number
  dataHora: string
}

export async function getCarWashes() {
  const { data } = await api.get<CarWash[]>('/api/carwashes')
  return data
}

export async function getCarWashServices(carWashId: string) {
  const { data } = await api.get<CarWashService[]>(
    `/api/carwashes/${carWashId}/services`,
  )

  return data
}

export async function getMyVehicles() {
  const { data } = await api.get<Vehicle[]>('/api/vehicles/me')
  return data
}

export async function createBooking(request: CreateBookingRequest) {
  const { data } = await api.post('/api/bookings', request)
  return data
}

export interface CreateVehicleRequest {
  brand: string
  model: string
  year: number
  category: string
  color?: string | null
}

export interface Slot { inicio: string; hora: string} 
export interface Availability { data: string; 
  duracaoMinutos: number; horarios: Slot[] }

export async function getAvailability(carWashId: string, 
  serviceId: string, date: string) {
    const { data } = await api.get<Availability>
      ('/api/bookings/availability', {
      params: { carWashId, serviceId, date },
    })
    return data;
}

export async function cancelBooking(id: string) {
  const { data } = await api.post(`/api/bookings/${id}/cancel`)
  return data;
}

export async function createVehicle(request: CreateVehicleRequest) {
  const { data } = await api.post<Vehicle>('/api/vehicles', request)
  return data
}

export async function getMyBookings() {
  const { data } = await api.get('/api/bookings/me')
  return data
}

export interface Slot { inicio: string; hora: string } // inicio ex.: "2026-12-28T07:30:00-03:00"
export interface Availability { data: string; duracaoMinutos: number; horarios: Slot[] }

export async function deleteVehicle(id: string | number) {
  await api.delete(`/api/vehicles/${id}`)
}
