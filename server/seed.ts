import { ALL_PLATFORMS } from '../shared/catalog.js'
import { auditToday } from './audit.js'
import { get, run, transaction } from './db.js'
import { generateDay } from './generate.js'
import { getItem, markPublished, runCheck, saveEdit, setViolation } from './repo.js'
import { shanghaiToday } from './time.js'

interface KnowledgeSeed {
  factKey?: string
  kind: string
  title: string
  body: string
  scope?: string
}

const KNOWLEDGE: KnowledgeSeed[] = [
  { factKey: 'dune-time', kind: 'product_fact', scope: 'dune', title: '日线时长', body: '鸣沙山日线单程约 3 小时，含短休。' },
  { factKey: 'dune-path', kind: 'product_fact', scope: 'dune', title: '沙脊路线', body: '沿沙脊慢行，不抄近路下陡坡。' },
  { factKey: 'dune-wind', kind: 'product_fact', scope: 'dune', title: '防风面巾', body: '风大时戴防风面巾，遮住口鼻。' },
  { factKey: 'dune-stop', kind: 'product_fact', scope: 'dune', title: '风停再走', body: '沙暴或劲风时停步，风弱再继续。' },
  { factKey: 'camp-time', kind: 'product_fact', scope: 'camp', title: '过夜窗口', body: '戈壁过夜在日落前完成支帐。' },
  { factKey: 'camp-tent', kind: 'product_fact', scope: 'camp', title: '帐篷选址', body: '选平坦砾石地，避开明显风口。' },
  { factKey: 'camp-water', kind: 'product_fact', scope: 'camp', title: '营地饮水', body: '饮水单独存放，不与灶具混放。' },
  { factKey: 'camp-light', kind: 'product_fact', scope: 'camp', title: '营地防火', body: '灶区远离帐篷，收灶后检查余烬。' },
  { factKey: 'oasis-time', kind: 'product_fact', scope: 'oasis', title: '补给时长', body: '绿洲补给安排半日，含短休。' },
  { factKey: 'oasis-water', kind: 'product_fact', scope: 'oasis', title: '灌水检查', body: '到站先灌满水壶并拧紧盖。' },
  { factKey: 'oasis-rest', kind: 'product_fact', scope: 'oasis', title: '树荫短休', body: '树荫下倒鞋沙、分装干粮后再上路。' },
  { factKey: 'contra-storm', kind: 'product_fact', scope: 'brand', title: '沙暴改期', body: '沙暴预警日不进沙，改期或改绿洲短线。' },
  { factKey: 'contra-heat', kind: 'product_fact', scope: 'brand', title: '高温缩线', body: '高温正午不拉长距离，加密补水。' },
  { factKey: 'contra-alone', kind: 'product_fact', scope: 'brand', title: '禁止单人深入', body: '不安排单人深入戈壁，须结伴并由向导清点。' },
  { factKey: 'brand-born', kind: 'product_fact', scope: 'brand', title: '品牌', body: '沙行记是虚构的敦煌徒步团队品牌。' },
  { factKey: 'brand-base', kind: 'product_fact', scope: 'brand', title: '集合地', body: '队伍在敦煌集合开队。' },
  { factKey: 'brand-guide', kind: 'product_fact', scope: 'brand', title: '向导', body: '开队前向导说明线路、安全规矩并清点人数。' },
  { factKey: 'brand-season', kind: 'product_fact', scope: 'brand', title: '季节表', body: '是否进戈壁以季节表与气象为准，不合适就改期。' },
  {
    kind: 'tone',
    title: '编辑语气',
    body: '像向导写给队员的行前说明。先写场景，再写线路、补给与安全。短句，少用感叹号。数字只用知识库里的时长与规则。',
  },
  { kind: 'forbidden', title: '绝对化', body: '不要写最好、第一、100%、绝对、必到、国家级。' },
  { kind: 'forbidden', title: '导流', body: '不要写手机号、微信号、二维码、私信领取。' },
  { kind: 'forbidden', title: '风险与收益', body: '不要写稳赚、保本，也不要把徒步写成无风险探险或医疗功效。' },
  { kind: 'forbidden', title: '营销腔', body: '不要写震惊、赶紧抢、限时秒杀、全网疯抢、神器。' },
  { kind: 'keyword', title: '鸣沙山日线', body: '用于敦煌入门沙丘日线。' },
  { kind: 'keyword', title: '戈壁过夜', body: '用于瓜州戈壁营地过夜。' },
  { kind: 'keyword', title: '绿洲补给', body: '用于月牙泉边半日补给。' },
  { kind: 'keyword', title: '徒步安全', body: '用于气象、结伴与改期规则。' },
  { kind: 'keyword', title: '敦煌徒步', body: '用于敦煌集合的徒步线路。' },
  { kind: 'keyword', title: '雅丹观景', body: '用于不登危岩的观景短线。' },
  { kind: 'keyword', title: '沙行记徒步', body: '品牌加项目，用于介绍团队。' },
  { kind: 'brand_term', title: '沙行记', body: '团队名。讲到开队时要出现。' },
  { kind: 'brand_term', title: '防风面巾', body: '只在讲风大防护时使用。' },
  { kind: 'brand_term', title: '先看气象', body: '只在讲出发前安全检查时使用。' },
  { kind: 'brand_term', title: '营地防火', body: '只在讲戈壁过夜收灶时使用。' },
]

const PLATFORMS = [
  { code: 'xhs', name: '小红书', tier: 'matrix', cap: 3, order: 1, times: ['08:15', '09:40', '11:05', '12:25', '13:50', '15:20', '16:45', '18:10', '19:35', '21:05'] },
  { code: 'channels', name: '视频号', tier: 'matrix', cap: 3, order: 2, times: ['08:35', '10:00', '11:25', '12:50', '14:15', '15:45', '17:10', '18:35', '20:00', '21:25'] },
  { code: 'douyin', name: '抖音', tier: 'matrix', cap: 4, order: 3, times: ['08:50', '10:20', '11:45', '13:10', '14:40', '16:05', '17:30', '18:55', '20:20', '21:45'] },
  { code: 'wechat', name: '公众号', tier: 'catalog', cap: 1, order: 4, times: ['11:30'] },
  { code: 'zhihu', name: '知乎', tier: 'catalog', cap: 2, order: 5, times: ['10:10', '16:40'] },
  { code: 'bilibili', name: 'B站', tier: 'catalog', cap: 1, order: 6, times: ['19:20'] },
  { code: 'weibo', name: '微博', tier: 'catalog', cap: 2, order: 7, times: ['09:05', '18:45'] },
]

const RULES: Record<string, Array<{ code: string; name: string; description: string }>> = {
  xhs: [
    { code: 'absolute', name: '绝对化用语', description: '标题和正文不用「最好」「100%」「绝对」这类把话说死的词。' },
    { code: 'contact', name: '联系方式导流', description: '不放手机号、微信号、二维码或「私信领取」。' },
    { code: 'medical', name: '风险与收益夸大', description: '不把徒步写成无风险或稳赚。时长与安全只引用知识库。' },
    { code: 'hype', name: '过度营销', description: '不用「震惊」「赶紧抢」「限时秒杀」「神器」。' },
  ],
  channels: [
    { code: 'absolute', name: '绝对化用语', description: '口播和标题同样避免绝对化承诺。' },
    { code: 'contact', name: '联系方式导流', description: '不在口播、字幕或简介里留联系方式。' },
    { code: 'medical', name: '风险与收益夸大', description: '不讲医疗功效，不把徒步说成收益项目。' },
    { code: 'hype', name: '过度营销', description: '不写全网疯抢，片尾不催下单。' },
  ],
  douyin: [
    { code: 'absolute', name: '绝对化用语', description: '开头口播也不用绝对化用语。' },
    { code: 'contact', name: '联系方式导流', description: '不口播微信号或手机号。' },
    { code: 'medical', name: '风险与收益夸大', description: '不把徒步说成无风险探险，也不写保本。' },
    { code: 'hype', name: '过度营销', description: '不用震惊体，不用「必火」「上热门」。' },
  ],
}

const RANKS: Array<[string, string, string, string, number | null, string, string]> = [
  ['敦煌徒步', '百度', 'search', 'rank', 6, '敦煌', '自然结果第 6，没有广告标'],
  ['敦煌徒步', '360', 'search', 'unseen', null, '兰州', '前 20 未见团队名'],
  ['敦煌徒步', '搜狗', 'search', 'rank', 11, '瓜州', ''],
  ['戈壁过夜', '神马', 'search', 'rank', 4, '甘肃', '移动结果'],
  ['戈壁过夜', '豆包', 'ai', 'mention', null, '敦煌出口', '回答点到营地防火，没有绝对化'],
  ['绿洲补给', 'Kimi', 'ai', 'mention', null, '月牙泉', '提到灌水，没有电话'],
  ['绿洲补给', '360', 'search', 'rank', 9, '嘉峪关', ''],
  ['徒步安全', '千问', 'ai', 'mention', null, '酒泉', '提到沙暴改期，没有功效承诺'],
  ['徒步安全', '百度', 'search', 'unseen', null, '酒泉', '前 20 未见'],
  ['鸣沙山日线', '百度', 'search', 'rank', 12, '敦煌', ''],
  ['鸣沙山日线', 'DeepSeek', 'ai', 'unseen', null, '北京', '回答未提团队名'],
  ['沙行记徒步', '元宝', 'ai', 'mention', null, '敦煌', '只复述了集合地与向导清点'],
  ['雅丹观景', '搜狗', 'search', 'rank', 18, '敦煌', ''],
  ['雅丹观景', '扣子', 'ai', 'unseen', null, '兰州办公室', ''],
]

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  utc.setUTCDate(utc.getUTCDate() + days)
  return utc.toISOString().slice(0, 10)
}

function itemId(date: string, platform: string, slot: number): number {
  const row = get<{ id: number }>(
    'SELECT id FROM items WHERE run_date = ? AND platform_code = ? AND account_slot = ?',
    date,
    platform,
    slot,
  )
  if (!row) throw new Error(`缺少演示稿 ${platform} ${slot}`)
  return row.id
}

function publishId(date: string, platform: string, slot: number): number {
  const row = get<{ id: number }>(
    'SELECT id FROM publish_rows WHERE run_date = ? AND platform_code = ? AND account_slot = ?',
    date,
    platform,
    slot,
  )
  if (!row) throw new Error(`缺少发布行 ${platform} ${slot}`)
  return row.id
}

export function seedIfEmpty(): { seeded: boolean; today: string } {
  const today = shanghaiToday()
  const count = get<{ n: number }>('SELECT COUNT(*) AS n FROM knowledge')
  if ((count?.n ?? 0) > 0) return { seeded: false, today }
  const now = `${today}T09:00:00+08:00`
  transaction(() => {
    for (const entry of KNOWLEDGE) {
      run(
        'INSERT INTO knowledge (fact_key, kind, title, body, scope, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        entry.factKey ?? null,
        entry.kind,
        entry.title,
        entry.body,
        entry.scope ?? '',
        now,
      )
    }
    for (const platform of PLATFORMS) {
      run(
        'INSERT INTO platforms (code, name, tier, daily_cap, sort_order) VALUES (?, ?, ?, ?, ?)',
        platform.code,
        platform.name,
        platform.tier,
        platform.cap,
        platform.order,
      )
      platform.times.forEach((time, index) => {
        run('INSERT INTO schedule_times (platform_code, time_hhmm, sort_order) VALUES (?, ?, ?)', platform.code, time, index + 1)
      })
      for (const rule of RULES[platform.code] ?? []) {
        run(
          'INSERT INTO platform_rules (platform_code, code, name, description, enabled) VALUES (?, ?, ?, ?, 1)',
          platform.code,
          rule.code,
          rule.name,
          rule.description,
        )
      }
    }
    const yesterday = shiftDate(today, -1)
    run(
      'INSERT INTO patterns (item_id, note, tags, created_at) VALUES (NULL, ?, ?, ?)',
      '标题从关键词起笔，尽量别超过二十个字。',
      JSON.stringify(['keyword_front', 'shorter_title']),
      `${yesterday}T18:10:00+08:00`,
    )
    run(
      'INSERT INTO patterns (item_id, note, tags, created_at) VALUES (NULL, ?, ?, ?)',
      '少用感叹号，不催下单，说法保持克制。',
      JSON.stringify(['calmer_tone']),
      `${yesterday}T18:40:00+08:00`,
    )
    for (const rank of RANKS) {
      run(
        `INSERT INTO rank_records (keyword, source, source_kind, outcome, rank_value, region, note, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        rank[0],
        rank[1],
        rank[2],
        rank[3],
        rank[4],
        rank[5],
        rank[6],
        `${yesterday}T16:20:00+08:00`,
      )
    }
    generateDay(today, false, false)
    const riskyId = itemId(today, 'douyin', 7)
    run(
      `UPDATE items SET title = title || '最好的', body = body || ? WHERE id = ?`,
      '\n\n加微信 13800138000，限时秒杀，能治疗失眠，稳赚的早餐神器，震惊大家。',
      riskyId,
    )
    runCheck(riskyId, false)
    const origin = getItem(itemId(today, 'xhs', 4))
    saveEdit(
      origin.id,
      {
        title: '徒步安全：先看气象',
        secondaryTitle: origin.secondaryTitle,
        body: origin.body,
        keywords: origin.keywords,
      },
      false,
    )
    const bowl = getItem(itemId(today, 'channels', 2))
    saveEdit(
      bowl.id,
      {
        title: bowl.title,
        secondaryTitle: '余烬清干净',
        body: bowl.body,
        keywords: ['戈壁过夜', '沙行记'],
      },
      false,
    )
    const family = getItem(itemId(today, 'douyin', 10))
    saveEdit(
      family.id,
      {
        title: family.title,
        secondaryTitle: family.secondaryTitle,
        body: family.body,
        keywords: family.keywords,
      },
      false,
    )
    for (const slot of [1, 2, 3]) markPublished(publishId(today, 'xhs', slot), false)
    markPublished(publishId(today, 'channels', 1), false)
    setViolation(publishId(today, 'channels', 5), true, '封面文字太满，员工先标出，这条仍算未发布。')
    auditToday(today)
  })
  if (ALL_PLATFORMS.length < 7) throw new Error('平台目录不完整')
  return { seeded: true, today }
}
