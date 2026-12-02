import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'

/** Local workshop only. Published / public demos stay read-only. */
export function writesEnabled(): boolean {
  return process.env.CONTENT_STUDIO_WRITABLE === '1'
}

export function assertWritable(): void {
  if (!writesEnabled()) {
    throw new HttpError(403, '公开演示为只读，不能修改数据。本地请设置 CONTENT_STUDIO_WRITABLE=1')
  }
}

/** Block mutating API calls unless the process explicitly opted into writable mode. */
export function guardMutations(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next()
    return
  }
  // Reserved probes are stubs: they never write studio state.
  if (req.path.startsWith('/api/reserved/')) {
    next()
    return
  }
  assertWritable()
  next()
}
