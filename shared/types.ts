export interface VideoShot {
  at: string
  visual: string
  material: string
}

export interface VideoPlan {
  durationSec: number
  source: 'local_material'
  script: string
  voiceover: string
  shots: VideoShot[]
  bridges: string[]
  style: {
    filter: string
    color: string
    size: string
    note: string
  }
  ffmpeg: {
    available: boolean
    skipped: boolean
    executed: false
    reason: string
    storyboardFile: string | null
    command: string | null
  }
}

export interface RuleChange {
  field: 'title' | 'secondaryTitle' | 'body' | 'imageBrief'
  rule: string
  code: string
  detail: string
  before: string
  after: string
}

export interface RuleLog {
  checkedAt: string
  passed: boolean
  changes: RuleChange[]
}

export interface KnowledgeEntry {
  id: number
  factKey: string | null
  kind: string
  title: string
  body: string
  scope: string
  updatedAt: string
}

export interface PlatformRule {
  id: number
  platformCode: string
  code: string
  name: string
  description: string
  enabled: boolean
}

export interface PlatformInfo {
  code: string
  name: string
  tier: 'matrix' | 'catalog'
  dailyCap: number
  times: string[]
  rules: PlatformRule[]
  publishedToday: number
  remaining: number
}

export interface ItemSummary {
  id: number
  date: string
  platformCode: string
  platformName: string
  accountSlot: number
  title: string
  secondaryTitle: string
  keywords: string[]
  status: string
  edited: boolean
}

export interface ContentItem extends ItemSummary {
  body: string
  imageBrief: string
  coverSvg: string
  videoPlan: VideoPlan
  videoSource: 'local_material'
  usedFacts: string[]
  promptContext: string
  appliedPatterns: string[]
  ruleLog: RuleLog
  createdAt: string
  updatedAt: string
}

export interface LearnedPattern {
  id: number
  itemId: number | null
  note: string
  tags: string[]
  createdAt: string
}

export interface DashboardData {
  date: string
  total: number
  edited: number
  ready: number
  published: number
  platforms: Array<{
    code: string
    name: string
    dailyCap: number
    published: number
    remaining: number
    capped: boolean
  }>
  items: ItemSummary[]
}

export interface PublishRow {
  id: number
  platformCode: string
  platformName: string
  accountSlot: number
  accountName: string
  plannedTime: string
  itemId: number | null
  title: string
  itemStatus: string
  status: '待发布' | '已发布' | '已达上限'
  canPublish: boolean
  blockReason: string
  violationFlag: boolean
  violationNote: string
}

export interface PublishBoard {
  date: string
  groups: Array<{
    code: string
    name: string
    dailyCap: number
    published: number
    remaining: number
    rows: PublishRow[]
  }>
}

export interface RankRecord {
  id: number
  keyword: string
  source: string
  sourceKind: string
  outcome: 'rank' | 'mention' | 'unseen'
  rankValue: number | null
  searchVolume: number | null
  answerRank: number | null
  region: string
  note: string
  recordedAt: string
}

export interface RankBoard {
  keywords: string[]
  sources: Array<{ name: string; kind: string }>
  records: RankRecord[]
  cells: Record<string, RankRecord | null>
}

export interface MetaInfo {
  product: string
  today: string
  llm: string
  llmConfigured?: boolean
  llmMode?: 'offline-template' | 'deepseek' | 'deepseek-readonly' | string
  ffmpeg: boolean
  readonly: boolean
  storage: 'file' | 'memory'
}
