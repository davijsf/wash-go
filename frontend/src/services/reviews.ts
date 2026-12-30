import { api } from '../lib/api'

export interface Review {
  id: string
  bookingId: string
  carWashId: string
  carWashNome: string
  servicoNome: string
  clienteNome: string
  nota: number
  comentario: string | null
  criadoEm: string
  atualizadoEm: string | null
  podeEditar: boolean
}

export interface CarWashReviews {
  media: number
  total: number
  distribuicao: number[] // índice 0 = 1 estrela ... 4 = 5 estrelas
  avaliacoes: Review[]
}

export interface SaveReview { bookingId?: string; nota: number; comentario: string }

export const createReview = (r: { bookingId: string; nota: number; comentario: string }) =>
  api.post<Review>('/api/reviews', r).then((x) => x.data)
export const updateReview = (id: string, r: { nota: number; comentario: string }) =>
  api.put<Review>(`/api/reviews/${id}`, r).then((x) => x.data)
export const getMyReviews = () => api.get<Review[]>('/api/reviews/me').then((x) => x.data)
export const getCarWashReviews = (carWashId: string) =>
  api.get<CarWashReviews>(`/api/reviews/carwash/${carWashId}`).then((x) => x.data)
export const getOwnerReviews = () => api.get<CarWashReviews>('/api/carwashes/me/reviews').then((x) => x.data)
