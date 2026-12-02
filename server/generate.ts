import { MATRIX, platformName, type MatrixCode } from '../shared/catalog.js'
import type { VideoPlan } from '../shared/types.js'
import { ANGLES, type Angle, type Voice } from './angles.js'
import { all, get, run, transaction } from './db.js'
import { coverSvg } from './cover.js'
import { HttpError } from './errors.js'
import { applyPatternTags } from './learn.js'
import { attachFfmpeg } from './media.js'
import { RULE_CODES, review, ruleLog } from './rules.js'
import { isDateKey, shanghaiNow } from './time.js'

interface FactRow {
  fact_key: string | null
  title: string
  body: string
  scope: string
  kind: string
}

interface PatternRow {
  note: string
  tags: string
}

const EXTRA: Record<MatrixCode, number> = { xhs: 0, channels: 4, douyin: 8 }

function bridges(platform: MatrixCode, slot: number): string[] {
  const table: Record<MatrixCode, [string, string, string]> = {
    xhs: ['硬切', '叠化 8 帧', '字幕卡 0.4 秒后硬切'],
    channels: ['硬切', '沿肩线或床沿做匹配剪', '淡入 6 帧'],
    douyin: ['硬切', '跳切', '口播句号处硬切'],
  }
  const set = [...table[platform]]
  if (slot % 2 === 0) set[1] = platform === 'douyin' ? '闪白 2 帧后跳切' : '交叉溶解 10 帧'
  return set
}

const STYLE: Record<MatrixCode, VideoPlan['style']> = {
  xhs: {
    size: '1080×1440',
    filter: '轻柔对比，轻微冷调，保留沙纹',
    color: '白底、竹叶青、沙色点缀',
    note: '封面标题两行以内，不加压促销角标',
  },
  channels: {
    size: '1080×1260',
    filter: '自然色彩，不磨皮，不提高饱和度',
    color: '白墙、沙丘、竹叶青边条',
    note: '字幕放在底部安全区，字号适中',
  },
  douyin: {
    size: '1080×1920',
    filter: '干净明亮，沙与天空层次清楚',
    color: '白底、墨色字、竹叶青点缀',
    note: '开口落在前 3 秒，不要花字铺满',
  },
}

function linesOf(body: string): string[] {
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function loadFacts(angle: Angle): string[] {
  const rows = all<FactRow>(
    `SELECT fact_key, title, body, scope, kind FROM knowledge WHERE kind = 'product_fact'`,
  )
  const lines: string[] = []
  for (const key of angle.factKeys) {
    const row = rows.find((item) => item.fact_key === key)
    if (row) lines.push(...linesOf(row.body))
  }
  for (const row of rows) {
    if (row.fact_key) continue
    if (row.scope === 'all' || angle.scopes.includes(row.scope)) lines.push(...linesOf(row.body))
  }
  if (lines.length < 2) {
    throw new HttpError(400, '可用的产品事实少于 2 条。请先在知识库补充，再生成。')
  }
  return lines
}

function knowledgeTexts(kind: string): string[] {
  return all<{ title: string; body: string }>(
    'SELECT title, body FROM knowledge WHERE kind = ? ORDER BY id',
    kind,
  ).map((row) => `${row.title}：${row.body}`)
}

function recentPatterns(): Array<{ note: string; tags: string[] }> {
  return all<PatternRow>('SELECT note, tags FROM patterns ORDER BY created_at DESC, id DESC LIMIT 8').map((row) => ({
    note: row.note,
    tags: JSON.parse(row.tags) as string[],
  }))
}

export function sharedPrompt(patterns: Array<{ note: string }>): string {
  const tone = knowledgeTexts('tone')
  const forbidden = knowledgeTexts('forbidden')
  const brands = knowledgeTexts('brand_term')
  return [
    '你是沙行记的内容编辑。只使用知识库里的事实。',
    '不要新增功效、排名、销量或联系方式，也不要访问网络。',
    '',
    '【近期人工修改，生成时优先遵守】',
    patterns.length ? patterns.map((item) => `- ${item.note}`).join('\n') : '- （还没有人工修改）',
    '',
    '【语气】',
    ...(tone.length ? tone.map((item) => `- ${item}`) : ['- （知识库里还没有语气）']),
    '',
    '【禁用说法】',
    ...(forbidden.length ? forbidden.map((item) => `- ${item}`) : ['- （知识库里还没有禁用说法）']),
    '',
    '【品牌词】',
    ...(brands.length ? brands.map((item) => `- ${item}`) : ['- （知识库里还没有品牌词）']),
  ].join('\n')
}

function taskPrompt(shared: string, platform: string, angle: Angle, facts: string[]): string {
  return [
    shared,
    '',
    '【本条任务】',
    `平台：${platformName(platform)}`,
    `账号：账号 ${angle.slot}`,
    `主题：${angle.topic}`,
    `关键词：${angle.keywords.join('、')}`,
    '标题以第一个关键词开头。正文用二级标题，事实句保持原样。',
    '视频素材来源只写本地素材，时长 15 到 60 秒。',
    '只能使用下列事实：',
    ...facts.map((fact) => `- ${fact}`),
  ].join('\n')
}

function buildBody(copy: Voice, facts: string[]): string {
  const mid = Math.ceil(facts.length / 2)
  const left = facts.slice(0, mid)
  const right = facts.slice(mid)
  return [
    copy.opener,
    '',
    `## ${copy.headings[0]}`,
    copy.bridge1,
    ...left,
    '',
    `## ${copy.headings[1]}`,
    copy.bridge2,
    ...right,
    '',
    `## ${copy.headings[2]}`,
    copy.closer,
    copy.weave,
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function timeline(total: number, count: number): Array<[number, number]> {
  const base = Math.floor(total / count)
  let extra = total - base * count
  let cursor = 0
  const spans: Array<[number, number]> = []
  for (let index = 0; index < count; index += 1) {
    const length = base + (extra > 0 ? 1 : 0)
    if (extra > 0) extra -= 1
    spans.push([cursor, cursor + length])
    cursor += length
  }
  return spans
}

function buildVideo(platform: MatrixCode, angle: Angle, facts: string[]): Omit<VideoPlan, 'ffmpeg'> {
  const duration = angle.duration + EXTRA[platform]
  const copy = angle.voice[platform]
  const spans = timeline(duration, angle.shots.length)
  const shots = angle.shots.map((shot, index) => ({
    at: `${spans[index][0]}-${spans[index][1]}秒`,
    visual: shot.visual,
    material: shot.material,
  }))
  const spokenFacts = duration < 22 ? facts.slice(0, 1) : facts.slice(0, 2)
  const voiceover = [copy.spoken, ...spokenFacts].join('')
  const script = [
    `${duration} 秒 · ${STYLE[platform].size} · 来源：本地素材`,
    '',
    ...shots.map((shot, index) =>
      [`${shot.at}｜${shot.visual}`, index === 0 ? `口播：${copy.spoken}` : '口播：接上一句，不要另加功效', `素材：${shot.material}`].join('\n'),
    ),
    '',
    `转场：${bridges(platform, angle.slot).join(' / ')}`,
  ].join('\n')
  const style = {
    ...STYLE[platform],
    note: STYLE[platform].note + (angle.slot % 3 === 0 ? ' 这一条用窗边侧光。' : ''),
  }
  return {
    durationSec: duration,
    source: 'local_material',
    script,
    voiceover,
    shots,
    bridges: bridges(platform, angle.slot),
    style,
  }
}

/**
 * 批次生成仍用本地模板，保证 30 条可离线重算。
 * DeepSeek 出稿走 /api/reserved/llm（见 server/reserved.ts + server/llm.ts）；
 * 配置 DEEPSEEK_API_KEY 且本机可写时可试调用，正式批次下一阶段再切 composeDraft。
 */
function composeDraft(platform: MatrixCode, angle: Angle, facts: string[], tags: Set<string>) {
  const copy = angle.voice[platform]
  const body = buildBody(copy, facts)
  const shaped = applyPatternTags(copy.title, body, angle.keywords[0], tags)
  const duration = angle.duration + EXTRA[platform]
  for (const keyword of angle.keywords) {
    if (!shaped.body.includes(keyword)) throw new Error(`正文缺少关键词：${keyword}`)
  }
  if (!shaped.title.startsWith(angle.keywords[0])) throw new Error(`标题缺少关键词：${angle.keywords[0]}`)
  for (const fact of facts) {
    if (!shaped.body.includes(fact)) throw new Error(`正文没有原样引用：${fact}`)
  }
  if (!shaped.body.includes('\n## ')) throw new Error('正文缺少二级标题')
  if (duration < 15 || duration > 60) throw new Error('视频时长超出 15 到 60 秒')
  return {
    title: shaped.title,
    secondaryTitle: copy.secondary,
    body: shaped.body,
    imageBrief: `${angle.imageBrief} 画面比例按 ${STYLE[platform].size}。`,
  }
}

function enabledCodes(platform: string): string[] {
  const codes = all<{ code: string }>(
    'SELECT code FROM platform_rules WHERE platform_code = ? AND enabled = 1 ORDER BY id',
    platform,
  ).map((row) => row.code)
  return codes.length ? codes : [...RULE_CODES]
}

function timesFor(platform: string): string[] {
  return all<{ time_hhmm: string }>(
    'SELECT time_hhmm FROM schedule_times WHERE platform_code = ? ORDER BY sort_order, id',
    platform,
  ).map((row) => row.time_hhmm)
}

function generateDayUnlocked(date: string, force: boolean): { count: number; runId: number } {
  if (!isDateKey(date)) throw new HttpError(400, '日期格式应为 YYYY-MM-DD')
  const existing = get<{ n: number }>('SELECT COUNT(*) AS n FROM items WHERE run_date = ?', date)
  if ((existing?.n ?? 0) > 0 && !force) {
    throw new HttpError(409, '这一天已经有批次。确认后才会覆盖。')
  }
  if ((existing?.n ?? 0) > 0 && force) {
    run('DELETE FROM items WHERE run_date = ?', date)
    run('DELETE FROM publish_rows WHERE run_date = ?', date)
  }
  const patterns = recentPatterns()
  const shared = sharedPrompt(patterns)
  const tags = new Set(patterns.flatMap((item) => item.tags))
  const now = shanghaiNow()
  const runId = run(
    'INSERT INTO generation_runs (run_date, prompt_context, item_count, created_at) VALUES (?, ?, ?, ?)',
    date,
    shared,
    30,
    now,
  )
  let count = 0
  for (const platform of MATRIX) {
    const codes = enabledCodes(platform.code)
    const times = timesFor(platform.code)
    for (const angle of ANGLES) {
      const facts = loadFacts(angle)
      const prompt = taskPrompt(shared, platform.code, angle, facts)
      const draft = composeDraft(platform.code, angle, facts, tags)
      const checked = review(draft.title, draft.secondaryTitle, draft.body, draft.imageBrief, codes)
      const video = attachFfmpeg(buildVideo(platform.code, angle, facts), `${date}-${platform.code}-${angle.slot}`)
      const cover = coverSvg({
        title: checked.title,
        platformCode: platform.code,
        slot: angle.slot,
        keyword: angle.keywords[0],
      })
      const status = checked.passed ? 'ready' : 'draft'
      const itemId = run(
        `INSERT INTO items (
          run_id, run_date, platform_code, account_slot, title, secondary_title, body, keywords,
          image_brief, cover_svg, video_plan, video_source, used_facts, prompt_context, applied_patterns,
          status, rule_log, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'local_material', ?, ?, ?, ?, ?, ?, ?)`,
        runId,
        date,
        platform.code,
        angle.slot,
        checked.title,
        checked.secondaryTitle,
        checked.body,
        JSON.stringify(angle.keywords),
        checked.imageBrief,
        cover,
        JSON.stringify(video),
        JSON.stringify(facts),
        prompt,
        JSON.stringify(patterns.map((item) => item.note)),
        status,
        JSON.stringify(ruleLog(checked, now)),
        now,
        now,
      )
      const planned = times.length ? times[(angle.slot - 1) % times.length] : '12:00'
      run(
        `INSERT INTO publish_rows (
          run_date, platform_code, account_slot, item_id, planned_time, status, violation_flag, violation_note
        ) VALUES (?, ?, ?, ?, ?, 'pending', 0, '')`,
        date,
        platform.code,
        angle.slot,
        itemId,
        planned,
      )
      count += 1
    }
  }
  return { count, runId }
}

export function generateDay(date: string, force = false, wrap = true): { count: number; runId: number } {
  if (!wrap) return generateDayUnlocked(date, force)
  return transaction(() => generateDayUnlocked(date, force))
}
