import { ApiError, demoRespond, forceDemoMode, resolveApiMode } from './demo/client'

export { ApiError }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const mode = await resolveApiMode()
  if (mode === 'demo') return demoRespond<T>(path, init)

  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
    if (response.status === 404 && path.startsWith('/api/')) {
      forceDemoMode()
      return demoRespond<T>(path, init)
    }
    const text = await response.text()
    const data = text ? (JSON.parse(text) as { error?: string }) : null
    if (!response.ok) {
      throw new ApiError(response.status, data?.error || `请求失败（${response.status}）`)
    }
    return data as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    forceDemoMode()
    return demoRespond<T>(path, init)
  }
}
