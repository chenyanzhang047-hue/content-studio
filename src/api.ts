export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const text = await response.text()
  const data = text ? (JSON.parse(text) as { error?: string }) : null
  if (!response.ok) {
    throw new ApiError(response.status, data?.error || `请求失败（${response.status}）`)
  }
  return data as T
}
