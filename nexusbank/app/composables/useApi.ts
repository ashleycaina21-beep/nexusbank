export interface ApiError {
  status: number
  message: string
  errors?: unknown
}

export const normalizeApiList = <T>(
  value: T[] | { items?: T[]; data?: T[] } | null | undefined
): T[] => {
  if (Array.isArray(value)) return value
  if (value && Array.isArray(value.items)) return value.items
  if (value && Array.isArray(value.data)) return value.data
  return []
}

export const useApi = () => {
  const runtimeConfig = useRuntimeConfig()
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const accessToken = useCookie<string | null>('nexusbank-access-token', {
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 15
  })

  async function request<T>(path: string, options: Record<string, unknown> = {}): Promise<T> {
    loading.value = true
    error.value = null
    const baseUrl = String(runtimeConfig.public.apiBaseUrl || 'http://localhost:3000/api').replace(/\/$/, '')
    const headers = new Headers((options.headers as HeadersInit | undefined) || {})
    if (accessToken.value) headers.set('Authorization', `Bearer ${accessToken.value}`)
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

    try {
      return await $fetch<T>(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
        ...options,
        headers
      })
    } catch (error: unknown) {
      const responseError = error as {
        response?: { status?: number; _data?: { message?: string | string[] } }
        status?: number
        data?: { message?: string | string[] }
      }
      const status = responseError.response?.status ?? responseError.status ?? 500
      const data = responseError.data ?? responseError.response?._data
      const isNetworkError = status === 500 && !data

      if (status === 401) {
        accessToken.value = null
        useState<unknown | null>('nexusbank-current-user', () => null).value = null
        if (import.meta.client) await navigateTo('/login')
      }

      const rawMessage = data?.message
      const apiError = {
        status,
        message: Array.isArray(rawMessage)
          ? rawMessage.join(', ')
          : rawMessage || (status === 401
            ? 'Unauthorized'
            : isNetworkError
              ? 'Cannot connect to the NexusBank backend'
              : status >= 500
                ? 'Server error'
                : 'Request failed'),
        errors: data
      } satisfies ApiError
      error.value = apiError
      throw apiError
    } finally {
      loading.value = false
    }
  }

  function clearError() {
    error.value = null
  }

  return { accessToken, loading, error, clearError, request }
}
