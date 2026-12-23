import { api } from '../lib/api'

export type FipeType = 'cars' | 'motorcycles'
export interface FipeItem { code: string; name: string }

const base = (t: FipeType) => `/api/fipe/${t}`

export const getFipeBrands = (t: FipeType) =>
  api.get<FipeItem[]>(`${base(t)}/brands`).then((r) => r.data)

export const getFipeModels = (t: FipeType, brand: string) =>
  api.get<FipeItem[]>(`${base(t)}/brands/${brand}/models`).then((r) => r.data)

export const getFipeYears = (t: FipeType, brand: string, model: string) =>
  api.get<FipeItem[]>(`${base(t)}/brands/${brand}/models/${model}/years`).then((r) => r.data)
