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
  { factKey: 'neck-time', kind: 'product_fact', scope: 'neck', title: '颈肩时长', body: '颈肩一轮 40 分钟。' },
  { factKey: 'neck-area', kind: 'product_fact', scope: 'neck', title: '颈肩部位', body: '主要按斜方肌和肩井一带。' },
  { factKey: 'neck-hold', kind: 'product_fact', scope: 'neck', title: '按压停留', body: '单点停留不超过 8 秒。' },
  { factKey: 'neck-stop', kind: 'product_fact', scope: 'neck', title: '客人叫停', body: '客人说停就停。' },
  { factKey: 'back-time', kind: 'product_fact', scope: 'back', title: '腰背时长', body: '腰背一轮 50 分钟。' },
  { factKey: 'back-pose', kind: 'product_fact', scope: 'back', title: '腰背体位', body: '俯卧，腰下垫薄枕。' },
  { factKey: 'back-area', kind: 'product_fact', scope: 'back', title: '腰背部位', body: '沿竖脊肌两侧按，不按脊柱棘突。' },
  { factKey: 'back-voice', kind: 'product_fact', scope: 'back', title: '腰背力度', body: '力度以客人能说话为准。' },
  { factKey: 'foot-time', kind: 'product_fact', scope: 'foot', title: '足部时长', body: '足部一轮 30 分钟。' },
  { factKey: 'foot-water', kind: 'product_fact', scope: 'foot', title: '泡脚水温', body: '先用约 40°C 的水泡脚，觉得烫就兑凉。' },
  { factKey: 'foot-area', kind: 'product_fact', scope: 'foot', title: '足部部位', body: '按足底和踝周，不按破皮和水疱。' },
  { factKey: 'contra-fever', kind: 'product_fact', scope: 'brand', title: '当天不做', body: '发热、皮肤破溃、骨折未固定，当天不做。' },
  { factKey: 'contra-preg', kind: 'product_fact', scope: 'brand', title: '孕妇范围', body: '孕妇只做肩背，不做腹部和腰骶。' },
  { factKey: 'contra-disc', kind: 'product_fact', scope: 'brand', title: '不写病名承诺', body: '不把推拿说成能解决颈椎病或腰椎间盘突出。' },
  { factKey: 'brand-born', kind: 'product_fact', scope: 'brand', title: '开业', body: '竹青堂 2014 年开在杭州拱墅。' },
  { factKey: 'brand-room', kind: 'product_fact', scope: 'brand', title: '房间', body: '一室一人，床与床之间没有通铺。' },
  { factKey: 'brand-book', kind: 'product_fact', scope: 'brand', title: '预约', body: '预约后到店。营业到 21:00，最晚 20:00 开始一轮。' },
  { factKey: 'brand-cert', kind: 'product_fact', scope: 'brand', title: '证书', body: '在岗理疗师持有推拿职业技能等级证书。' },
  {
    kind: 'tone',
    title: '编辑语气',
    body: '像诊所前台写给客人的说明。先写场景，再写店里的时长、部位和禁忌。短句，少用感叹号。数字只用知识库里的分钟、水温和年份。',
  },
  { kind: 'forbidden', title: '绝对化', body: '不要写最好、第一、100%、绝对、根治、国家级。' },
  { kind: 'forbidden', title: '导流', body: '不要写手机号、微信号、二维码、私信领取。' },
  { kind: 'forbidden', title: '医疗与收益', body: '不要写治疗、降血糖、抗癌、减肥药、稳赚、保本，也不要把推拿写成能治病。' },
  { kind: 'forbidden', title: '营销腔', body: '不要写震惊、赶紧抢、限时秒杀、全网疯抢、神器。' },
  { kind: 'keyword', title: '颈肩推拿', body: '用于 40 分钟颈肩一轮。' },
  { kind: 'keyword', title: '腰背推拿', body: '用于 50 分钟腰背一轮。' },
  { kind: 'keyword', title: '足部推拿', body: '用于泡脚后的 30 分钟足部一轮。' },
  { kind: 'keyword', title: '推拿禁忌', body: '用于进门要问的当天不做和孕期范围。' },
  { kind: 'keyword', title: '下班肩颈', body: '用于下班后赶上最晚开场的颈肩。' },
  { kind: 'keyword', title: '杭州推拿', body: '用于说明店在杭州拱墅，不写第二座城市。' },
  { kind: 'keyword', title: '竹青堂推拿', body: '品牌加项目，用于介绍这家店。' },
  { kind: 'brand_term', title: '竹青堂', body: '诊所名。讲到店时要出现。' },
  { kind: 'brand_term', title: '按压停留', body: '只在讲单点不超过 8 秒时使用。' },
  { kind: 'brand_term', title: '先问禁忌', body: '只在讲进门询问时使用。' },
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
    { code: 'medical', name: '医疗与收益夸大', description: '不把推拿写成治疗、降血糖或稳赚。时长和温度只引用店内说明。' },
    { code: 'hype', name: '过度营销', description: '不用「震惊」「赶紧抢」「限时秒杀」「神器」。' },
  ],
  channels: [
    { code: 'absolute', name: '绝对化用语', description: '口播和标题同样避免绝对化承诺。' },
    { code: 'contact', name: '联系方式导流', description: '不在口播、字幕或简介里留联系方式。' },
    { code: 'medical', name: '医疗与收益夸大', description: '不讲医疗效果，不把推拿说成收益项目。' },
    { code: 'hype', name: '过度营销', description: '不写全网疯抢，片尾不催下单。' },
  ],
  douyin: [
    { code: 'absolute', name: '绝对化用语', description: '开头口播也不用绝对化用语。' },
    { code: 'contact', name: '联系方式导流', description: '不口播微信号或手机号。' },
    { code: 'medical', name: '医疗与收益夸大', description: '不把推拿说成治疗手段，也不写保本。' },
    { code: 'hype', name: '过度营销', description: '不用震惊体，不用「必火」「上热门」。' },
  ],
}

const RANKS: Array<[string, string, string, string, number | null, string, string]> = [
  ['颈肩推拿', '百度', 'search', 'rank', 6, '杭州拱墅', '自然结果第 6，没有广告标'],
  ['颈肩推拿', '360', 'search', 'unseen', null, '上海', '前 20 未见店名'],
  ['颈肩推拿', '搜狗', 'search', 'rank', 11, '杭州办公室', ''],
  ['腰背推拿', '神马', 'search', 'rank', 4, '浙江', '移动结果'],
  ['腰背推拿', '豆包', 'ai', 'mention', null, '杭州出口', '回答点到垫枕，没有绝对化'],
  ['足部推拿', 'Kimi', 'ai', 'mention', null, '杭州办公室', '提到水温，没有电话'],
  ['足部推拿', '360', 'search', 'rank', 9, '成都', ''],
  ['推拿禁忌', '千问', 'ai', 'mention', null, '深圳', '提到发热不做，没有功效承诺'],
  ['推拿禁忌', '百度', 'search', 'unseen', null, '深圳', '前 20 未见'],
  ['杭州推拿', '百度', 'search', 'rank', 12, '杭州拱墅', ''],
  ['杭州推拿', 'DeepSeek', 'ai', 'unseen', null, '北京', '回答未提店名'],
  ['竹青堂推拿', '元宝', 'ai', 'mention', null, '杭州', '只复述了开业年份和单人房'],
  ['下班肩颈', '搜狗', 'search', 'rank', 18, '拱墅', ''],
  ['下班肩颈', '扣子', 'ai', 'unseen', null, '杭州办公室', ''],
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
        title: '推拿禁忌：先问',
        secondaryTitle: origin.secondaryTitle,
        body: origin.body.replace('证书编号不在这条的范围里。\n', ''),
        keywords: origin.keywords,
      },
      false,
    )
    const bowl = getItem(itemId(today, 'channels', 2))
    saveEdit(
      bowl.id,
      {
        title: bowl.title,
        secondaryTitle: '腰下垫薄枕',
        body: bowl.body,
        keywords: ['腰背推拿', '竹青堂'],
      },
      false,
    )
    const family = getItem(itemId(today, 'douyin', 10))
    saveEdit(
      family.id,
      {
        title: family.title,
        secondaryTitle: family.secondaryTitle,
        body: family.body.replace('时长和力度以到店说明为准。\n', '').replace('床边放着就行。\n', ''),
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
