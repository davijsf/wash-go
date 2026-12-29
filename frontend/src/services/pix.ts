import { api } from '../lib/api'

export type PixKeyType = 'Cpf' | 'Cnpj' | 'Email' | 'Telefone' | 'Aleatoria'

export interface PixKey { configurada: boolean; tipo: PixKeyType | null; chave: string | null }

export interface PixTransfer {
  bookingId: string
  valor: number
  beneficiario: string
  chaveMascarada: string
  copiaECola: string
  pagamentoInformado: boolean
}

// dono
export const getPixKey = () => api.get<PixKey>('/api/carwashes/me/pix').then((r) => r.data)
export const savePixKey = (tipo: PixKeyType, chave: string) =>
  api.put<PixKey>('/api/carwashes/me/pix', { tipo, chave }).then((r) => r.data)
export const confirmPayment = (bookingId: string) =>
  api.post(`/api/carwashes/me/bookings/${bookingId}/confirm-payment`).then((r) => r.data)
export const denyPayment = (bookingId: string) =>
  api.post(`/api/carwashes/me/bookings/${bookingId}/deny-payment`).then((r) => r.data)

// cliente
export const getPixTransfer = (bookingId: string) =>
  api.get<PixTransfer>(`/api/bookings/${bookingId}/pix`).then((r) => r.data)
export const informPayment = (bookingId: string) =>
  api.post(`/api/bookings/${bookingId}/payment-informed`).then((r) => r.data)
