import snapshot from './snapshot.json'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Snapshot = typeof snapshot

const data = snapshot as Snapshot

let mode: 'unknown' | 'live' | 'demo' = 'unknown'

export function isDemoMode(): boolean {
  return mode === 'demo'
}

export async function resolveApiMode(): Promise<'live' | 'demo'> {
  if (mode === 'live' || mode === 'demo') return mode
  try {
    const response = await fetch('/api/meta', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
    })
    if (response.ok) {
      mode = 'live'
      return mode
    }
  } catch {
    // published static host has no Express API
  }
  mode = 'demo'
  return mode
}

export function forceDemoMode(): void {
  mode = 'demo'
}

function readonlyError(): never {
  throw new ApiError(403, '公开演示为只读。完整可写版请在本机运行：npm install && npm run dev')
}

export function demoRespond<T>(path: string, init?: RequestInit): T {
  const url = new URL(path, 'http://demo.local')
  const pathname = url.pathname
  const method = (init?.method ?? 'GET').toUpperCase()

  if (method !== 'GET' && method !== 'HEAD') {
    const reserved = pathname.match(/^\/api\/reserved\/([^/]+)$/)
    if (reserved) {
      const name = reserved[1] as keyof Snapshot['reserved']
      const payload = data.reserved[name]
      if (!payload) throw new ApiError(404, '没有这个接口')
      return payload as T
    }
    readonlyError()
  }

  if (pathname === '/api/meta') return data.meta as T
  if (pathname === '/api/dashboard') return data.dashboard as T
  if (pathname === '/api/knowledge') return data.knowledge as T
  if (pathname === '/api/batch') return data.batch as T
  if (pathname === '/api/patterns') return data.patterns as T
  if (pathname === '/api/platforms') return data.platforms as T
  if (pathname === '/api/publish') return data.publish as T
  if (pathname === '/api/ranks') return data.ranks as T

  const itemMatch = pathname.match(/^\/api\/items\/(\d+)$/)
  if (itemMatch) {
    const item = data.items[itemMatch[1] as keyof typeof data.items]
    if (!item) throw new ApiError(404, '没有这条内容')
    return item as T
  }

  throw new ApiError(404, '没有这个接口')
}
