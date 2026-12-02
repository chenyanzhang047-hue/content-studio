import { timingSafeEqual } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'

/** Cursor / common PaaS hosts — never allow studio mutations here. */
export function isPublishedHost(): boolean {
  return Boolean(
    process.env.CURSOR_APP_ID
      || process.env.VERCEL
      || process.env.FLY_APP_NAME
      || process.env.RENDER
      || process.env.RAILWAY_ENVIRONMENT
      || process.env.CONTENT_STUDIO_FORCE_READONLY === '1',
  )
}

function writeToken(): string {
  return process.env.CONTENT_STUDIO_WRITE_TOKEN?.trim() ?? ''
}

/**
 * Local workshop only.
 * Needs an explicit writable flag AND a non-empty write token.
 * Published hosts cannot enable writes even if those env vars are set.
 */
export function writesEnabled(): boolean {
  if (isPublishedHost()) return false
  return process.env.CONTENT_STUDIO_WRITABLE === '1' && writeToken().length > 0
}

function bearerToken(req: Request): string {
  const header = req.get('authorization') ?? ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match?.[1]?.trim() ?? ''
}

function tokensMatch(provided: string, expected: string): boolean {
  const left = Buffer.from(provided)
  const right = Buffer.from(expected)
  if (left.length === 0 || left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

/** Require a valid local write credential on the request. */
export function assertWriteAuth(req: Request): void {
  if (!writesEnabled()) {
    throw new HttpError(403, '公开演示为只读，不能修改数据。本地请用 npm run dev 启动可写工作室。')
  }
  const expected = writeToken()
  const provided = bearerToken(req)
  if (!tokensMatch(provided, expected)) {
    throw new HttpError(401, '未授权：缺少有效的写入凭证')
  }
}

export function assertWritable(): void {
  if (!writesEnabled()) {
    throw new HttpError(403, '公开演示为只读，不能修改数据。本地请用 npm run dev 启动可写工作室。')
  }
}

/** Block mutating API calls unless the caller presents a valid local write token. */
export function guardMutations(req: Request, _res: Response, next: NextFunction): void {
  try {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next()
      return
    }
    // Reserved probes are stubs: they never write studio state.
    if (req.path.startsWith('/api/reserved/')) {
      next()
      return
    }
    assertWriteAuth(req)
    next()
  } catch (error) {
    next(error)
  }
}
