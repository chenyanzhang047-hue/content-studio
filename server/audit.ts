import fs from 'node:fs'
import { MATRIX } from '../shared/catalog.js'
import type { RuleLog, VideoPlan } from '../shared/types.js'
import { all, get } from './db.js'
import { ffmpegInstalled } from './media.js'

interface Row {
  id: number
  platform_code: string
  account_slot: number
  title: string
  secondary_title: string
  body: string
  keywords: string
  cover_svg: string
  video_plan: string
  video_source: string
  used_facts: string
  prompt_context: string
  applied_patterns: string
  status: string
  rule_log: string
}

function fail(message: string): never {
  throw new Error(`演示数据检查未通过：${message}`)
}

export function auditToday(date: string): void {
  const rows = all<Row>(
    `SELECT id, platform_code, account_slot, title, secondary_title, body, keywords, cover_svg,
            video_plan, video_source, used_facts, prompt_context, applied_patterns, status, rule_log
     FROM items WHERE run_date = ?`,
    date,
  )
  if (rows.length !== 30) fail(`今天应有 30 条，实际 ${rows.length}`)
  const titles = new Set<string>()
  const bodies = new Set<string>()
  for (const platform of MATRIX) {
    const mine = rows.filter((row) => row.platform_code === platform.code)
    if (mine.length !== 10) fail(`${platform.name} 不是 10 条`)
  }
  for (const row of rows) {
    const keywords = JSON.parse(row.keywords) as string[]
    const facts = JSON.parse(row.used_facts) as string[]
    const plan = JSON.parse(row.video_plan) as VideoPlan
    const applied = JSON.parse(row.applied_patterns) as string[]
    const log = JSON.parse(row.rule_log) as RuleLog
    titles.add(row.title)
    bodies.add(row.body)
    if (!row.title.startsWith(keywords[0])) fail(`标题未以关键词开头：${row.title}`)
    for (const keyword of keywords) {
      if (!row.body.includes(keyword)) fail(`正文缺少 ${keyword}：${row.title}`)
    }
    if (!row.body.includes('\n## ')) fail(`正文没有二级标题：${row.title}`)
    for (const fact of facts) {
      if (!row.body.includes(fact)) fail(`事实没有原样出现：${fact}`)
    }
    if (plan.durationSec < 15 || plan.durationSec > 60) fail(`时长越界：${row.title}`)
    if (plan.source !== 'local_material' || row.video_source !== 'local_material') fail(`素材来源不对：${row.title}`)
    if (plan.shots.length < 4) fail(`镜头不足：${row.title}`)
    if (plan.shots.some((shot) => !shot.material.includes('本地素材'))) fail(`镜头未标明本地素材：${row.title}`)
    if (plan.bridges.length < 3 || !plan.script || !plan.voiceover) fail(`分镜不完整：${row.title}`)
    if (!plan.style.filter || !plan.style.color || !plan.style.size || !plan.style.note) fail(`画面备注不完整：${row.title}`)
    if (plan.ffmpeg.executed !== false) fail(`不应该编码视频：${row.title}`)
    if (ffmpegInstalled()) {
      if (plan.ffmpeg.skipped || !plan.ffmpeg.storyboardFile || !fs.existsSync(plan.ffmpeg.storyboardFile)) {
        fail(`ffmpeg 存在时仍应留下分镜说明：${row.title}`)
      }
    } else if (!plan.ffmpeg.skipped) {
      fail(`没有 ffmpeg 时应跳过：${row.title}`)
    }
    if (!row.cover_svg.includes('<svg')) fail(`封面不是 SVG：${row.title}`)
    if (!row.prompt_context.includes('近期人工修改')) fail(`提示上下文没有学习记录：${row.title}`)
    if (applied.length < 1) fail(`没有写入已应用的学习记录：${row.title}`)
    if (/1[3-9]\d{9}|微信|治疗|震惊|神器|限时秒杀|稳赚|最好/.test(row.title + row.body)) {
      fail(`预检后仍有风险句：${row.title}`)
    }
    if (!log.passed) fail(`有稿未通过预检：${row.title}`)
  }
  if (titles.size !== 30) fail('标题有重复')
  if (bodies.size !== 30) fail('正文有重复')
  const poisoned = rows.find((row) => row.platform_code === 'douyin' && row.account_slot === 7)
  if (!poisoned) fail('缺少抖音账号 7')
  const poisonLog = JSON.parse(poisoned.rule_log) as RuleLog
  if (poisonLog.changes.length < 3) fail('风险句预检没有留下改写记录')
  if (!poisonLog.changes.some((change) => change.before.includes('13800138000'))) fail('预检记录里没有演示用的风险句')
  const edits = get<{ n: number }>('SELECT COUNT(*) AS n FROM edits')
  if ((edits?.n ?? 0) < 3) fail('人工修改样本不足')
  const patterns = get<{ n: number }>('SELECT COUNT(*) AS n FROM patterns')
  if ((patterns?.n ?? 0) < 5) fail('学习记录不足')
  const xhsCap = get<{ daily_cap: number }>("SELECT daily_cap FROM platforms WHERE code = 'xhs'")
  const xhsPublished = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM publish_rows WHERE run_date = ? AND platform_code = 'xhs' AND status = 'published'`,
    date,
  )
  if (xhsCap?.daily_cap !== 3 || xhsPublished?.n !== 3) fail('小红书上限演示不正确')
  const channelPublished = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM publish_rows WHERE run_date = ? AND platform_code = 'channels' AND status = 'published'`,
    date,
  )
  if (channelPublished?.n !== 1) fail('视频号已发布数量不对')
  const flagged = get<{ n: number }>('SELECT COUNT(*) AS n FROM publish_rows WHERE violation_flag = 1')
  if ((flagged?.n ?? 0) < 1) fail('缺少人工违规标记')
  const ranks = get<{ n: number }>('SELECT COUNT(*) AS n FROM rank_records')
  if ((ranks?.n ?? 0) < 8) fail('排名样本不足')
}
