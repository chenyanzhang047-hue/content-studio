import { PLATFORM_LIST } from '../shared/catalog.js'
import { all, get, run } from './db.js'

const RULES = [
  { code: 'absolute', name: '绝对化用语', description: '标题、正文和配图说明不用「最好」「100%」「绝对」。' },
  { code: 'contact', name: '联系方式导流', description: '不放手机号、微信号、二维码或「私信领取」。' },
  { code: 'medical', name: '医疗与收益夸大', description: '不写治疗、降血糖或稳赚。' },
  { code: 'hype', name: '过度营销', description: '不用震惊、限时秒杀、神器。' },
]

function clock(total: number): string {
  const hour = Math.floor(total / 60)
  const minute = total % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function staggered(index: number): string[] {
  const start = 8 * 60 + (index * 17) % (6 * 60)
  return [clock(start), clock(Math.min(start + 240, 21 * 60 + 40))]
}

/** 补上名单里还没有的平台。不改已有配额、时间和矩阵规则。 */
export function ensureCatalog(): void {
  PLATFORM_LIST.forEach((platform, index) => {
    const order = index + 1
    const found = get<{ code: string }>('SELECT code FROM platforms WHERE code = ?', platform.code)
    if (!found) {
      run(
        'INSERT INTO platforms (code, name, tier, daily_cap, sort_order) VALUES (?, ?, ?, ?, ?)',
        platform.code,
        platform.name,
        platform.tier,
        platform.tier === 'matrix' ? 3 : 1,
        order,
      )
      staggered(index).forEach((time, timeIndex) => {
        run(
          'INSERT INTO schedule_times (platform_code, time_hhmm, sort_order) VALUES (?, ?, ?)',
          platform.code,
          time,
          timeIndex + 1,
        )
      })
    } else {
      run('UPDATE platforms SET name = ?, sort_order = ? WHERE code = ?', platform.name, order, platform.code)
      if (platform.tier === 'catalog') {
        const times = all<{ time_hhmm: string }>(
          'SELECT time_hhmm FROM schedule_times WHERE platform_code = ? ORDER BY sort_order, id',
          platform.code,
        )
        if (times.length === 1) {
          const [hour, minute] = times[0].time_hhmm.split(':').map(Number)
          const start = hour * 60 + minute
          let later = Math.min(start + 240, 21 * 60 + 40)
          if (later - start < 30) later = Math.max(8 * 60, start - 240)
          run(
            'INSERT INTO schedule_times (platform_code, time_hhmm, sort_order) VALUES (?, ?, ?)',
            platform.code,
            clock(later),
            times.length + 1,
          )
        }
      }
    }
    const rules = get<{ n: number }>('SELECT COUNT(*) AS n FROM platform_rules WHERE platform_code = ?', platform.code)
    if ((rules?.n ?? 0) === 0) {
      for (const rule of RULES) {
        run(
          'INSERT INTO platform_rules (platform_code, code, name, description, enabled) VALUES (?, ?, ?, ?, 1)',
          platform.code,
          rule.code,
          rule.name,
          rule.description,
        )
      }
    }
  })
}
