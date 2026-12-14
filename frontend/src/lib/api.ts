import axios, { isAxiosError } from 'axios'

export const TOKEN_KEY = 'washgo.token'

export const api = axios.create()

// Anexa o token JWT em toda requisição
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Extrai uma mensagem legível de erros da API (ProblemDetails ou erros de validação). */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Não foi possível conectar ao servidor.'

    const data = error.response.data as
      | { detail?: string; errors?: Record<string, string[]> }
      | undefined

    if (data?.errors) {
      const first = Object.values(data.errors).flat()[0]
      if (first) return first
    }
    if (data?.detail) return data.detail
    if (error.response.status === 429) return 'Muitas tentativas. Aguarde um minuto.'
  }
  return 'Algo deu errado. Tente novamente.'
}
