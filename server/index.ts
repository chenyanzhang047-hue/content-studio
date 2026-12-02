import express, { type Request, type Response } from 'express'
import { guardMutations, writesEnabled } from './access.js'
import { activeClient, deepseekConfigured } from './llm.js'
import { initDb, storageMode } from './db.js'
import { HttpError } from './errors.js'
import { ffmpegInstalled, markdownPack, zipPack } from './media.js'
import {
  createBatch,
  createKnowledge,
  createRank,
  dashboard,
  deleteKnowledge,
  deleteRank,
  getItem,
  listBatch,
  listKnowledge,
  listPatterns,
  listPlatforms,
  listRanks,
  markPublished,
  publishBoard,
  runCheck,
  saveEdit,
  savePlatform,
  setRuleEnabled,
  setViolation,
  updateKnowledge,
} from './repo.js'
import { ensureCatalog } from './catalog-sync.js'
import { draftWithModel, encodeClip, publishInBrowser, queryLiveRank } from './reserved.js'
import { seedIfEmpty } from './seed.js'
import { shanghaiToday } from './time.js'

initDb()
const seeded = seedIfEmpty()
ensureCatalog()
if (seeded.seeded) console.log(`已写入 ${seeded.today} 的演示数据`)
else console.log('沿用已有本地数据库')

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})
app.use(guardMutations)

function dateOf(value: unknown): string {
  return typeof value === 'string' && value ? value : shanghaiToday()
}

function numericId(value: string): number {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '编号不正确')
  return id
}

app.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html><meta charset="utf-8"><title>内容工坊</title><p>接口在运行。请打开 <a href="http://127.0.0.1:5173">http://127.0.0.1:5173</a></p>`)
})

app.get('/api/meta', (_req, res) => {
  res.json({
    product: '内容工坊',
    today: shanghaiToday(),
    llm: activeClient.id,
    llmConfigured: deepseekConfigured(),
    llmMode: deepseekConfigured() ? (writesEnabled() ? 'deepseek' : 'deepseek-readonly') : 'offline-template',
    ffmpeg: ffmpegInstalled(),
    readonly: !writesEnabled(),
    storage: storageMode(),
  })
})

app.get('/api/dashboard', (req, res) => {
  res.json(dashboard(dateOf(req.query.date)))
})

app.get('/api/knowledge', (_req, res) => {
  res.json(listKnowledge())
})

app.post('/api/knowledge', (req, res) => {
  res.status(201).json(createKnowledge(req.body))
})

app.put('/api/knowledge/:id', (req, res) => {
  res.json(updateKnowledge(numericId(req.params.id), req.body))
})

app.delete('/api/knowledge/:id', (req, res) => {
  deleteKnowledge(numericId(req.params.id))
  res.json({ ok: true })
})

app.get('/api/batch', (req, res) => {
  res.json(listBatch(dateOf(req.query.date)))
})

app.post('/api/batch/generate', (req, res) => {
  const date = dateOf(req.body?.date)
  const force = Boolean(req.body?.force)
  res.json(createBatch(date, force))
})

app.get('/api/items/:id', (req, res) => {
  res.json(getItem(numericId(req.params.id)))
})

app.put('/api/items/:id', (req, res) => {
  const result = saveEdit(numericId(req.params.id), {
    title: String(req.body?.title ?? ''),
    secondaryTitle: String(req.body?.secondaryTitle ?? ''),
    body: String(req.body?.body ?? ''),
    keywords: Array.isArray(req.body?.keywords) ? req.body.keywords.map(String) : [],
  })
  res.json(result)
})

app.post('/api/items/:id/check', (req, res) => {
  res.json(runCheck(numericId(req.params.id)))
})

app.get('/api/items/:id/cover.svg', (req, res) => {
  const item = getItem(numericId(req.params.id))
  res.type('image/svg+xml').send(item.coverSvg)
})

app.get('/api/items/:id/pack.md', (req, res) => {
  const item = getItem(numericId(req.params.id))
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
  res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''%E6%96%87%E6%A1%88.md")
  res.send(markdownPack(item))
})

app.get('/api/items/:id/pack.zip', (req, res) => {
  const item = getItem(numericId(req.params.id))
  res.setHeader('Content-Type', 'application/zip')
  res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''%E5%86%85%E5%AE%B9%E5%8C%85.zip")
  res.send(zipPack(item))
})

app.get('/api/patterns', (_req, res) => {
  res.json(listPatterns())
})

app.get('/api/platforms', (req, res) => {
  res.json(listPlatforms(dateOf(req.query.date)))
})

app.put('/api/platforms/:code', (req, res) => {
  const times = Array.isArray(req.body?.times) ? req.body.times.map(String) : []
  res.json(savePlatform(req.params.code, { dailyCap: Number(req.body?.dailyCap), times }))
})

app.put('/api/rules/:id', (req, res) => {
  setRuleEnabled(numericId(req.params.id), Boolean(req.body?.enabled))
  res.json({ ok: true })
})

app.get('/api/publish', (req, res) => {
  res.json(publishBoard(dateOf(req.query.date)))
})

app.post('/api/publish/:id/mark', (req, res) => {
  res.json(markPublished(numericId(req.params.id)))
})

app.post('/api/publish/:id/violation', (req, res) => {
  setViolation(numericId(req.params.id), Boolean(req.body?.flag), String(req.body?.note ?? ''))
  res.json({ ok: true })
})

app.get('/api/ranks', (_req, res) => {
  res.json(listRanks())
})

app.post('/api/ranks', (req, res) => {
  res.status(201).json(
    createRank({
      keyword: String(req.body?.keyword ?? ''),
      source: String(req.body?.source ?? ''),
      outcome: String(req.body?.outcome ?? ''),
      rankValue: req.body?.rankValue == null || req.body?.rankValue === '' ? null : Number(req.body.rankValue),
      searchVolume: req.body?.searchVolume == null || req.body?.searchVolume === '' ? null : Number(req.body.searchVolume),
      answerRank: req.body?.answerRank == null || req.body?.answerRank === '' ? null : Number(req.body.answerRank),
      region: String(req.body?.region ?? ''),
      note: String(req.body?.note ?? ''),
    }),
  )
})

app.post('/api/reserved/:name', (req, res, next) => {
  void (async () => {
    if (req.params.name === 'llm') {
      res.json(await draftWithModel(req.body))
      return
    }
    if (req.params.name === 'render') {
      res.json(encodeClip(Number(req.body?.seconds)))
      return
    }
    if (req.params.name === 'browser') {
      res.json(publishInBrowser())
      return
    }
    if (req.params.name === 'ranks') {
      res.json(queryLiveRank())
      return
    }
    throw new HttpError(404, '没有这个接口')
  })().catch(next)
})

app.delete('/api/ranks/:id', (req, res) => {
  deleteRank(numericId(req.params.id))
  res.json({ ok: true })
})

app.use('/api', (_req, res) => {
  res.status(404).json({ error: '没有这个接口' })
})

app.use((error: unknown, _req: Request, res: Response, _next: unknown) => {
  const status = error instanceof HttpError ? error.status : 500
  const message = error instanceof Error ? error.message : '服务器处理失败'
  if (status === 500) console.error(error)
  res.status(status).json({ error: message })
})

const port = 8787
app.listen(port, '127.0.0.1', () => {
  console.log(`内容工坊接口 http://127.0.0.1:${port}`)
  console.log('页面请打开 http://127.0.0.1:5173')
}).on('error', (error) => {
  console.error(error)
  process.exit(1)
})
