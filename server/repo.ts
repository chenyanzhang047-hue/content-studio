import { KIND_LABEL, MATRIX, SCOPE_LABEL, SOURCES, platformName } from '../shared/catalog.js'
import type {
  ContentItem,
  DashboardData,
  ItemSummary,
  KnowledgeEntry,
  LearnedPattern,
  PlatformInfo,
  PublishBoard,
  PublishRow,
  RankBoard,
  RankRecord,
  RuleLog,
  VideoPlan,
} from '../shared/types.js'
import { all, get, run, transaction } from './db.js'
import { HttpError } from './errors.js'
import { generateDay } from './generate.js'
import { classifyEdit, type EditSnapshot } from './learn.js'
import { coverSvg } from './cover.js'
import { review, ruleLog } from './rules.js'
import { clusterWarning, isDateKey, shanghaiNow } from './time.js'

interface ItemRow {
  id: number
  run_date: string
  platform_code: string
  account_slot: number
  title: string
  secondary_title: string
  body: string
  keywords: string
  image_brief: string
  cover_svg: string
  video_plan: string
  video_source: string
  used_facts: string
  prompt_context: string
  applied_patterns: string
  status: string
  rule_log: string
  created_at: string
  updated_at: string
  edit_count?: number
}

function asItem(row: ItemRow): ContentItem {
  return {
    id: row.id,
    date: row.run_date,
    platformCode: row.platform_code,
    platformName: platformName(row.platform_code),
    accountSlot: row.account_slot,
    title: row.title,
    secondaryTitle: row.secondary_title,
    body: row.body,
    keywords: JSON.parse(row.keywords) as string[],
    imageBrief: row.image_brief,
    coverSvg: row.cover_svg,
    videoPlan: JSON.parse(row.video_plan) as VideoPlan,
    videoSource: 'local_material',
    usedFacts: JSON.parse(row.used_facts) as string[],
    promptContext: row.prompt_context,
    appliedPatterns: JSON.parse(row.applied_patterns) as string[],
    status: row.status,
    ruleLog: JSON.parse(row.rule_log) as RuleLog,
    edited: (row.edit_count ?? 0) > 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function summary(item: ContentItem): ItemSummary {
  return {
    id: item.id,
    date: item.date,
    platformCode: item.platformCode,
    platformName: item.platformName,
    accountSlot: item.accountSlot,
    title: item.title,
    secondaryTitle: item.secondaryTitle,
    keywords: item.keywords,
    status: item.status,
    edited: item.edited,
  }
}

const ITEM_FIELDS = `id, run_date, platform_code, account_slot, title, secondary_title, body, keywords,
  image_brief, cover_svg, video_plan, video_source, used_facts, prompt_context, applied_patterns,
  status, rule_log, created_at, updated_at`

function listRows(date: string): ItemRow[] {
  return all<ItemRow>(
    `SELECT ${ITEM_FIELDS},
      (SELECT COUNT(*) FROM edits e WHERE e.item_id = items.id) AS edit_count
     FROM items WHERE run_date = ?`,
    date,
  )
}

function sortItems<T extends { platformCode: string; accountSlot: number }>(items: T[]): T[] {
  const order = MATRIX.map((item) => item.code)
  return [...items].sort(
    (a, b) => order.indexOf(a.platformCode as (typeof order)[number]) - order.indexOf(b.platformCode as (typeof order)[number]) || a.accountSlot - b.accountSlot,
  )
}

export function listBatch(date: string): ItemSummary[] {
  assertDate(date)
  return sortItems(listRows(date).map(asItem).map(summary))
}

export function getItem(id: number): ContentItem {
  const row = get<ItemRow>(
    `SELECT ${ITEM_FIELDS},
      (SELECT COUNT(*) FROM edits e WHERE e.item_id = items.id) AS edit_count
     FROM items WHERE id = ?`,
    id,
  )
  if (!row) throw new HttpError(404, '没有这条稿')
  return asItem(row)
}

function assertDate(date: string): void {
  if (!isDateKey(date)) throw new HttpError(400, '日期格式应为 YYYY-MM-DD')
}

function publishedCount(date: string, platform: string): number {
  return get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM publish_rows WHERE run_date = ? AND platform_code = ? AND status = 'published'`,
    date,
    platform,
  )?.n ?? 0
}

export function dashboard(date: string): DashboardData {
  assertDate(date)
  const items = sortItems(listRows(date).map(asItem))
  const platforms = MATRIX.map((platform) => {
    const cap = get<{ daily_cap: number }>('SELECT daily_cap FROM platforms WHERE code = ?', platform.code)?.daily_cap ?? 0
    const published = publishedCount(date, platform.code)
    return {
      code: platform.code,
      name: platform.name,
      dailyCap: cap,
      published,
      remaining: Math.max(0, cap - published),
      capped: published >= cap,
    }
  })
  return {
    date,
    total: items.length,
    edited: items.filter((item) => item.edited).length,
    ready: items.filter((item) => item.status === 'ready').length,
    published: items.filter((item) => item.status === 'published').length,
    platforms,
    items: items.map(summary),
  }
}

export function listKnowledge(): KnowledgeEntry[] {
  return all<{
    id: number
    fact_key: string | null
    kind: string
    title: string
    body: string
    scope: string
    updated_at: string
  }>('SELECT id, fact_key, kind, title, body, scope, updated_at FROM knowledge ORDER BY kind, id').map((row) => ({
    id: row.id,
    factKey: row.fact_key,
    kind: row.kind,
    title: row.title,
    body: row.body,
    scope: row.scope,
    updatedAt: row.updated_at,
  }))
}

function assertKnowledge(input: { kind: string; title: string; body: string; scope: string }): void {
  if (!KIND_LABEL[input.kind]) throw new HttpError(400, '条目类型不正确')
  if (!input.title.trim() || [...input.title].length > 40) throw new HttpError(400, '标题需要 1 到 40 个字')
  if (!input.body.trim() || input.body.length > 2000) throw new HttpError(400, '正文不能为空，且不超过 2000 字')
  if (input.kind === 'product_fact' && !SCOPE_LABEL[input.scope]) throw new HttpError(400, '请选择适用范围')
}

export function createKnowledge(input: { kind: string; title: string; body: string; scope: string }): KnowledgeEntry {
  const scope = input.kind === 'product_fact' ? input.scope : ''
  assertKnowledge({ ...input, scope: input.kind === 'product_fact' ? scope : 'all' })
  const id = run(
    'INSERT INTO knowledge (fact_key, kind, title, body, scope, updated_at) VALUES (NULL, ?, ?, ?, ?, ?)',
    input.kind,
    input.title.trim(),
    input.body.trim(),
    scope,
    shanghaiNow(),
  )
  return listKnowledge().find((item) => item.id === id)!
}

export function updateKnowledge(id: number, input: { kind: string; title: string; body: string; scope: string }): KnowledgeEntry {
  const current = get<{ id: number }>('SELECT id FROM knowledge WHERE id = ?', id)
  if (!current) throw new HttpError(404, '没有这条知识')
  const scope = input.kind === 'product_fact' ? input.scope : ''
  assertKnowledge({ ...input, scope: input.kind === 'product_fact' ? scope : 'all' })
  run(
    'UPDATE knowledge SET kind = ?, title = ?, body = ?, scope = ?, updated_at = ? WHERE id = ?',
    input.kind,
    input.title.trim(),
    input.body.trim(),
    scope,
    shanghaiNow(),
    id,
  )
  return listKnowledge().find((item) => item.id === id)!
}

export function deleteKnowledge(id: number): void {
  const current = get<{ id: number }>('SELECT id FROM knowledge WHERE id = ?', id)
  if (!current) throw new HttpError(404, '没有这条知识')
  run('DELETE FROM knowledge WHERE id = ?', id)
}

function scheduleTimes(code: string): string[] {
  return all<{ time_hhmm: string }>(
    'SELECT time_hhmm FROM schedule_times WHERE platform_code = ? ORDER BY sort_order, id',
    code,
  ).map((row) => row.time_hhmm)
}

export function listPlatforms(date: string): PlatformInfo[] {
  assertDate(date)
  const rules = all<{
    id: number
    platform_code: string
    code: string
    name: string
    description: string
    enabled: number
  }>('SELECT id, platform_code, code, name, description, enabled FROM platform_rules ORDER BY id')
  return all<{ code: string; name: string; tier: 'matrix' | 'catalog'; daily_cap: number }>(
    'SELECT code, name, tier, daily_cap FROM platforms ORDER BY sort_order',
  ).map((platform) => {
    const published = publishedCount(date, platform.code)
    return {
      code: platform.code,
      name: platform.name,
      tier: platform.tier,
      dailyCap: platform.daily_cap,
      times: scheduleTimes(platform.code),
      rules: rules
        .filter((rule) => rule.platform_code === platform.code)
        .map((rule) => ({
          id: rule.id,
          platformCode: rule.platform_code,
          code: rule.code,
          name: rule.name,
          description: rule.description,
          enabled: rule.enabled === 1,
        })),
      publishedToday: published,
      remaining: Math.max(0, platform.daily_cap - published),
    }
  })
}

function assertTimes(times: string[]): void {
  if (times.length < 1 || times.length > 12) throw new HttpError(400, '每天至少 1 个、最多 12 个发布时间')
  for (const time of times) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new HttpError(400, `时间格式不对：${time}`)
  }
}

export function savePlatform(code: string, input: { dailyCap: number; times: string[] }): { warning: string | null } {
  const platform = get<{ code: string; tier: string }>('SELECT code, tier FROM platforms WHERE code = ?', code)
  if (!platform) throw new HttpError(404, '没有这个平台')
  if (!Number.isInteger(input.dailyCap) || input.dailyCap < 0 || input.dailyCap > 30) {
    throw new HttpError(400, '每日上限请填 0 到 30 的整数')
  }
  assertTimes(input.times)
  transaction(() => {
    run('UPDATE platforms SET daily_cap = ? WHERE code = ?', input.dailyCap, code)
    run('DELETE FROM schedule_times WHERE platform_code = ?', code)
    input.times.forEach((time, index) => {
      run('INSERT INTO schedule_times (platform_code, time_hhmm, sort_order) VALUES (?, ?, ?)', code, time, index + 1)
    })
    const pending = all<{ id: number; account_slot: number }>(
      `SELECT id, account_slot FROM publish_rows WHERE platform_code = ? AND status = 'pending'`,
      code,
    )
    for (const row of pending) {
      const time = input.times[(row.account_slot - 1) % input.times.length]
      run('UPDATE publish_rows SET planned_time = ? WHERE id = ?', time, row.id)
    }
  })
  const warnings = [clusterWarning(input.times)]
  if (platform.tier === 'matrix' && input.times.length < 10) warnings.push('矩阵平台建议准备 10 个时间，和账号一一对应。')
  return { warning: warnings.filter(Boolean).join('') || null }
}

export function setRuleEnabled(id: number, enabled: boolean): void {
  const rule = get<{ id: number }>('SELECT id FROM platform_rules WHERE id = ?', id)
  if (!rule) throw new HttpError(404, '没有这条规则')
  run('UPDATE platform_rules SET enabled = ? WHERE id = ?', enabled ? 1 : 0, id)
}

function enabledCodes(platform: string): string[] {
  const codes = all<{ code: string }>(
    'SELECT code FROM platform_rules WHERE platform_code = ? AND enabled = 1 ORDER BY id',
    platform,
  ).map((row) => row.code)
  return codes.length ? codes : ['absolute', 'contact', 'medical', 'hype']
}

function refreshCover(item: { title: string; platformCode: string; accountSlot: number; keywords: string[] }): string {
  return coverSvg({
    title: item.title,
    platformCode: item.platformCode,
    slot: item.accountSlot,
    keyword: item.keywords[0] ?? '沙行记',
  })
}

export function saveEdit(id: number, input: EditSnapshot, wrap = true): { item: ContentItem; pattern: LearnedPattern } {
  const work = () => {
    const current = getItem(id)
    if (current.status === 'published') throw new HttpError(400, '已发布的稿不在这里改，避免和看板不一致')
    const keywords = input.keywords.map((item) => item.trim()).filter(Boolean)
    if (!input.title.trim() || [...input.title].length > 40) throw new HttpError(400, '标题需要 1 到 40 个字')
    if (!input.secondaryTitle.trim() || [...input.secondaryTitle].length > 40) throw new HttpError(400, '副标题需要 1 到 40 个字')
    if (!input.body.trim() || input.body.length > 8000) throw new HttpError(400, '正文不能为空')
    if (keywords.length < 1 || keywords.length > 6) throw new HttpError(400, '请保留 1 到 6 个关键词')
    const before: EditSnapshot = {
      title: current.title,
      secondaryTitle: current.secondaryTitle,
      body: current.body,
      keywords: current.keywords,
    }
    const after: EditSnapshot = {
      title: input.title.trim(),
      secondaryTitle: input.secondaryTitle.trim(),
      body: input.body.trim(),
      keywords,
    }
    const learned = classifyEdit(before, after)
    const now = shanghaiNow()
    const cover = refreshCover({ ...current, title: after.title, keywords })
    run(
      `UPDATE items SET title = ?, secondary_title = ?, body = ?, keywords = ?, cover_svg = ?, status = 'edited', updated_at = ? WHERE id = ?`,
      after.title,
      after.secondaryTitle,
      after.body,
      JSON.stringify(after.keywords),
      cover,
      now,
      id,
    )
    run(
      `INSERT INTO edits (item_id, before_json, after_json, pattern_note, pattern_tags, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      JSON.stringify(before),
      JSON.stringify(after),
      learned.note,
      JSON.stringify(learned.tags),
      now,
    )
    const patternId = run(
      'INSERT INTO patterns (item_id, note, tags, created_at) VALUES (?, ?, ?, ?)',
      id,
      learned.note,
      JSON.stringify(learned.tags),
      now,
    )
    return {
      item: getItem(id),
      pattern: { id: patternId, itemId: id, note: learned.note, tags: learned.tags, createdAt: now },
    }
  }
  return wrap ? transaction(work) : work()
}

export function runCheck(id: number, wrap = true): ContentItem {
  const work = () => {
    const current = getItem(id)
    if (current.status === 'published') throw new HttpError(400, '已发布的稿不再改预检状态')
    const checked = review(current.title, current.secondaryTitle, current.body, current.imageBrief, enabledCodes(current.platformCode))
    const now = shanghaiNow()
    const cover = refreshCover({ ...current, title: checked.title })
    run(
      `UPDATE items SET title = ?, secondary_title = ?, body = ?, image_brief = ?, cover_svg = ?, status = ?, rule_log = ?, updated_at = ? WHERE id = ?`,
      checked.title,
      checked.secondaryTitle,
      checked.body,
      checked.imageBrief,
      cover,
      checked.passed ? 'ready' : 'draft',
      JSON.stringify(ruleLog(checked, now)),
      now,
      id,
    )
    return getItem(id)
  }
  return wrap ? transaction(work) : work()
}

export function listPatterns(): {
  patterns: LearnedPattern[]
  edits: Array<{ id: number; itemId: number; note: string; beforeTitle: string; afterTitle: string; createdAt: string }>
  latestContext: string
  latestDate: string
} {
  const patterns = all<{ id: number; item_id: number | null; note: string; tags: string; created_at: string }>(
    'SELECT id, item_id, note, tags, created_at FROM patterns ORDER BY created_at DESC, id DESC',
  ).map((row) => ({
    id: row.id,
    itemId: row.item_id,
    note: row.note,
    tags: JSON.parse(row.tags) as string[],
    createdAt: row.created_at,
  }))
  const edits = all<{ id: number; item_id: number; pattern_note: string; before_json: string; after_json: string; created_at: string }>(
    'SELECT id, item_id, pattern_note, before_json, after_json, created_at FROM edits ORDER BY id DESC LIMIT 20',
  ).map((row) => {
    const before = JSON.parse(row.before_json) as { title: string }
    const after = JSON.parse(row.after_json) as { title: string }
    return {
      id: row.id,
      itemId: row.item_id,
      note: row.pattern_note,
      beforeTitle: before.title,
      afterTitle: after.title,
      createdAt: row.created_at,
    }
  })
  const latest = get<{ run_date: string; prompt_context: string }>(
    'SELECT run_date, prompt_context FROM generation_runs ORDER BY id DESC LIMIT 1',
  )
  return {
    patterns,
    edits,
    latestContext: latest?.prompt_context ?? '',
    latestDate: latest?.run_date ?? '',
  }
}

export function publishBoard(date: string): PublishBoard {
  assertDate(date)
  const groups = MATRIX.map((platform) => {
    const cap = get<{ daily_cap: number }>('SELECT daily_cap FROM platforms WHERE code = ?', platform.code)?.daily_cap ?? 0
    const published = publishedCount(date, platform.code)
    const rows = all<{
      id: number
      account_slot: number
      item_id: number | null
      planned_time: string
      status: string
      violation_flag: number
      violation_note: string
      title: string | null
      item_status: string | null
    }>(
      `SELECT p.id, p.account_slot, p.item_id, p.planned_time, p.status, p.violation_flag, p.violation_note,
              i.title, i.status AS item_status
       FROM publish_rows p
       LEFT JOIN items i ON i.id = p.item_id
       WHERE p.run_date = ? AND p.platform_code = ?
       ORDER BY p.account_slot`,
      date,
      platform.code,
    ).map((row): PublishRow => {
      const itemStatus = row.item_status ?? 'draft'
      let status: PublishRow['status'] = '待发布'
      let blockReason = ''
      if (row.status === 'published') status = '已发布'
      else if (published >= cap) {
        status = '已达上限'
        blockReason = '已达上限'
      } else if (itemStatus !== 'ready') {
        blockReason = itemStatus === 'edited' ? '改过之后要重新预检' : '尚未预检'
      }
      const canPublish = row.status !== 'published' && itemStatus === 'ready' && published < cap
      return {
        id: row.id,
        platformCode: platform.code,
        platformName: platform.name,
        accountSlot: row.account_slot,
        accountName: `手机 ${row.account_slot} · 账号 ${row.account_slot}`,
        plannedTime: row.planned_time,
        itemId: row.item_id,
        title: row.title ?? '（这一天还没有稿）',
        itemStatus,
        status,
        canPublish,
        blockReason,
        violationFlag: row.violation_flag === 1,
        violationNote: row.violation_note,
      }
    })
    return {
      code: platform.code,
      name: platform.name,
      dailyCap: cap,
      published,
      remaining: Math.max(0, cap - published),
      rows,
    }
  })
  return { date, groups }
}

export function markPublished(rowId: number, wrap = true): PublishBoard {
  const work = () => {
    const row = get<{ id: number; run_date: string; platform_code: string; item_id: number | null; status: string }>(
      'SELECT id, run_date, platform_code, item_id, status FROM publish_rows WHERE id = ?',
      rowId,
    )
    if (!row) throw new HttpError(404, '没有这条发布记录')
    if (row.status === 'published') throw new HttpError(400, '已经记过已发布')
    if (!row.item_id) throw new HttpError(400, '这一行还没有稿')
    const item = get<{ status: string }>('SELECT status FROM items WHERE id = ?', row.item_id)
    if (!item || item.status !== 'ready') throw new HttpError(400, '这篇还没通过预检，不能记成已发布')
    const cap = get<{ daily_cap: number }>('SELECT daily_cap FROM platforms WHERE code = ?', row.platform_code)?.daily_cap ?? 0
    if (publishedCount(row.run_date, row.platform_code) >= cap) throw new HttpError(409, '已达上限')
    const now = shanghaiNow()
    run(`UPDATE publish_rows SET status = 'published', published_at = ? WHERE id = ?`, now, rowId)
    run(`UPDATE items SET status = 'published', updated_at = ? WHERE id = ?`, now, row.item_id)
    return publishBoard(row.run_date)
  }
  return wrap ? transaction(work) : work()
}

export function setViolation(rowId: number, flag: boolean, note: string): void {
  const row = get<{ id: number }>('SELECT id FROM publish_rows WHERE id = ?', rowId)
  if (!row) throw new HttpError(404, '没有这条发布记录')
  if (note.length > 200) throw new HttpError(400, '备注不超过 200 字')
  run('UPDATE publish_rows SET violation_flag = ?, violation_note = ? WHERE id = ?', flag ? 1 : 0, note.trim(), rowId)
}

export function listRanks(): RankBoard {
  const records = all<{
    id: number
    keyword: string
    source: string
    source_kind: string
    outcome: 'rank' | 'mention' | 'unseen'
    rank_value: number | null
    search_volume: number | null
    answer_rank: number | null
    region: string
    note: string
    recorded_at: string
  }>('SELECT id, keyword, source, source_kind, outcome, rank_value, search_volume, answer_rank, region, note, recorded_at FROM rank_records ORDER BY recorded_at DESC, id DESC').map(
    (row): RankRecord => ({
      id: row.id,
      keyword: row.keyword,
      source: row.source,
      sourceKind: row.source_kind,
      outcome: row.outcome,
      rankValue: row.rank_value,
      searchVolume: row.search_volume,
      answerRank: row.answer_rank,
      region: row.region,
      note: row.note,
      recordedAt: row.recorded_at,
    }),
  )
  const keywordSet = new Set<string>(
    all<{ title: string }>(`SELECT title FROM knowledge WHERE kind = 'keyword' ORDER BY id`).map((row) => row.title),
  )
  for (const record of records) keywordSet.add(record.keyword)
  const cells: Record<string, RankRecord | null> = {}
  const keywords = [...keywordSet]
  for (const keyword of keywords) {
    for (const source of SOURCES) {
      const key = `${keyword}||${source.name}`
      cells[key] = records.find((record) => record.keyword === keyword && record.source === source.name) ?? null
    }
  }
  return {
    keywords,
    sources: SOURCES.map((source) => ({ name: source.name, kind: source.kind })),
    records,
    cells,
  }
}

export function createRank(input: {
  keyword: string
  source: string
  outcome: string
  rankValue: number | null
  searchVolume: number | null
  answerRank: number | null
  region: string
  note: string
}): RankRecord {
  const keyword = input.keyword.trim()
  if (!keyword || [...keyword].length > 30) throw new HttpError(400, '关键词需要 1 到 30 个字')
  const source = SOURCES.find((item) => item.name === input.source)
  if (!source) throw new HttpError(400, '来源不在目录里')
  if (input.outcome !== 'rank' && input.outcome !== 'mention' && input.outcome !== 'unseen') {
    throw new HttpError(400, '请选择排名、提及或未见')
  }
  let rankValue: number | null = null
  if (input.outcome === 'rank') {
    if (!Number.isInteger(input.rankValue) || (input.rankValue ?? 0) < 1 || (input.rankValue ?? 0) > 100) {
      throw new HttpError(400, '排名请填 1 到 100 的整数')
    }
    rankValue = input.rankValue
  }
  let searchVolume: number | null = null
  if (input.searchVolume != null) {
    if (!Number.isInteger(input.searchVolume) || input.searchVolume < 0 || input.searchVolume > 99999999) {
      throw new HttpError(400, '搜索量请填 0 到 99999999 的整数，或留空')
    }
    searchVolume = input.searchVolume
  }
  let answerRank: number | null = null
  if (input.answerRank != null) {
    if (!Number.isInteger(input.answerRank) || input.answerRank < 1 || input.answerRank > 100) {
      throw new HttpError(400, '回答名次请填 1 到 100 的整数，或留空')
    }
    answerRank = input.answerRank
  }
  if ((input.region ?? '').length > 40) throw new HttpError(400, '地区或 IP 备注不超过 40 字')
  if ((input.note ?? '').length > 200) throw new HttpError(400, '补充说明不超过 200 字')
  const id = run(
    `INSERT INTO rank_records (keyword, source, source_kind, outcome, rank_value, search_volume, answer_rank, region, note, recorded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    keyword,
    source.name,
    source.kind,
    input.outcome,
    rankValue,
    searchVolume,
    answerRank,
    (input.region ?? '').trim(),
    (input.note ?? '').trim(),
    shanghaiNow(),
  )
  const board = listRanks()
  return board.records.find((record) => record.id === id)!
}

export function deleteRank(id: number): void {
  const row = get<{ id: number }>('SELECT id FROM rank_records WHERE id = ?', id)
  if (!row) throw new HttpError(404, '没有这条排名记录')
  run('DELETE FROM rank_records WHERE id = ?', id)
}

let batchGenerateCount = 0
const BATCH_GENERATE_CAP = 20

export function createBatch(date: string, force: boolean): { count: number } {
  batchGenerateCount += 1
  if (batchGenerateCount > BATCH_GENERATE_CAP) {
    throw new HttpError(429, '本进程生成次数已达上限，请重启本地服务后再试')
  }
  const result = generateDay(date, force, true)
  return { count: result.count }
}
