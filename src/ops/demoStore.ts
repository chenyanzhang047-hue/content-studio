/** Local prototype state mirroring the HTML reference (沙行记 branding). */

const KEY = 'content-studio-ops-v2'

export type OpsTask = {
  id: number
  p: string
  title: string
  body: string
  keywords: string
  state: string
  staff?: string
}

export type OpsPlatform = {
  n: string
  limit: number
  time: string
  on: boolean
  done: number
}

export type OpsQueueItem = {
  name: string
  priority: string
  state: string
  node?: string
}

export type OpsState = {
  brand: string
  running: boolean
  tasks: OpsTask[]
  platforms: OpsPlatform[]
  feedback: Array<{ p: string; before: string; after: string; reason: string }>
  jobs: string[]
  queue: OpsQueueItem[]
  records: Record<string, string[][]>
  config: Record<string, string[]>
}

const TITLES = [
  '鸣沙山日线清晨开走',
  '戈壁过夜分区指南',
  '绿洲补给半日节奏',
  '沙行记客户案例',
  '徒步安全保障说明',
  '敦煌集合开队纪实',
  '防风面巾用法',
  '雅丹观景短线',
  '沙暴改期规则',
  '季节表与气象',
]

const P = ['小红书', '抖音', '视频号']

const PLATFORM_NAMES = [
  '微信公众号', '知乎', '百家号', '今日头条', '搜狐号', '网易号', '微博', '马蜂窝', 'B站', '企业官网',
  '360快传号', '一点资讯', '简书', '豆瓣', '即刻', '东方号', '趣头条', '绿洲', 'CSDN', '掘金',
  '博客园', '开源中国', 'SegmentFault', '企鹅号', '腾讯内容开放平台',
]

function defaults(): OpsState {
  return {
    brand: '沙行记',
    running: true,
    tasks: Array.from({ length: 30 }, (_, i) => ({
      id: i + 1,
      p: P[Math.floor(i / 10)],
      title: TITLES[i % 10],
      body: '从沙行记真实线路与安全保障出发，介绍准备、执行与收队要点。',
      keywords: '沙行记，戈壁徒步，敦煌',
      state: i % 10 < 2 ? '已确认' : i % 10 < 8 ? '待审核' : '生成中',
    })),
    platforms: PLATFORM_NAMES.map((n, i) => ({
      n,
      limit: (i % 3) + 1,
      time: ['09:00', '10:30', '14:00', '16:30', '19:00'][i % 5],
      on: i < 10,
      done: i < 5 ? 1 : 0,
    })),
    feedback: [],
    jobs: [],
    queue: [],
    records: {},
    config: {},
  }
}

let memory: OpsState | null = null

export function loadOps(): OpsState {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as OpsState
      memory = {
        ...defaults(),
        ...parsed,
        records: parsed.records || {},
        config: parsed.config || {},
        queue: parsed.queue || [],
      }
      return memory
    }
  } catch {
    // ignore
  }
  memory = defaults()
  return memory
}

export function saveOps(state: OpsState = loadOps()): void {
  memory = state
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // ignore quota
  }
}

export function resetOps(): OpsState {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
  memory = defaults()
  saveOps(memory)
  return memory
}
